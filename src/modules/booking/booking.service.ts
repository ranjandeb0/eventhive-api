import pool from "../../config/db";
import type { IBooking } from "./booking.interface";
import { AppError, type ApiErrorDetail } from "../../utils/AppError";

const createBookingIntoDB = async (attendee_id: number, payload: IBooking) => {
    const errors: ApiErrorDetail[] = [];

    if (!payload || typeof payload !== "object") {
        throw new AppError(400, "Validation Error", [{ message: "Request body is required" }]);
    }
    if (typeof payload.event_id !== "number" || !Number.isInteger(payload.event_id) || payload.event_id <= 0) {
        errors.push({ field: "event_id", message: "event_id must be a positive integer" });
    }
    if (typeof payload.tickets_booked !== "number" || !Number.isInteger(payload.tickets_booked) || payload.tickets_booked <= 0) {
        errors.push({ field: "tickets_booked", message: "Must be at least 1" });
    }

    if (errors.length > 0) {
        throw new AppError(400, "Validation Error", errors);
    }

    const { event_id, tickets_booked } = payload;

    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        const eventResult = await client.query(
            `SELECT organizer_id, date, available_seats, price FROM events WHERE id = $1 FOR UPDATE;`,
            [event_id]
        );

        if (eventResult.rowCount === 0) {
            throw new AppError(404, "Event not found");
        }

        const event = eventResult.rows[0];
        if (event.organizer_id === attendee_id) {
            throw new AppError(403, "Organizers cannot book their own events");
        }

        const eventDate = new Date(event.date);
        if (eventDate < new Date()) {
            throw new AppError(400, "The event date has already passed");
        }

        if (event.available_seats < tickets_booked) {
            throw new AppError(400, "Insufficient available seats for this event");
        }

        const totalPrice = Number((Number(event.price) * tickets_booked).toFixed(2));
        const result = await client.query(
            `
            INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *;
            `,
            [event_id, attendee_id, tickets_booked, totalPrice, "confirmed"]
        );

        await client.query(
            `
            UPDATE events
            SET available_seats = available_seats - $1, updated_at = NOW()
            WHERE id = $2;
            `,
            [tickets_booked, event_id]
        );

        await client.query("COMMIT");
        return result.rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

const getUserBookingsFromDB = async (userId: number) => {
    const result = await pool.query(
        `
        SELECT b.id,
        json_build_object(
            'id', e.id,
            'title', e.title,
            'date', e.date,
            'location', e.location
        ) AS event,
        b.tickets_booked,
        b.total_price,
        b.status,
        b.created_at
        FROM bookings b
        JOIN events e ON b.event_id = e.id
        WHERE b.attendee_id = $1
        ORDER BY b.created_at DESC;
        `,
        [userId]
    );

    return result.rows;
};

const cancelBookingInDB = async (bookingId: number, userId: number) => {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        const bookingResult = await client.query(
            `
            SELECT b.id, b.attendee_id, b.status, b.tickets_booked, b.event_id, e.date
            FROM bookings b
            JOIN events e ON b.event_id = e.id
            WHERE b.id = $1
            FOR UPDATE OF b, e;
            `,
            [bookingId]
        );

        if (bookingResult.rowCount === 0) {
            throw new AppError(404, "Booking not found");
        }

        const booking = bookingResult.rows[0];

        if (booking.attendee_id !== userId) {
            throw new AppError(403, "Booking belongs to another user");
        }

        if (booking.status === "cancelled") {
            throw new AppError(409, "Booking already cancelled");
        }

        const eventDate = new Date(booking.date);
        if (eventDate < new Date()) {
            throw new AppError(400, "Event already passed");
        }

        const result = await client.query(
            `
            UPDATE bookings
            SET status = $1, updated_at = NOW()
            WHERE id = $2
            RETURNING *;
            `,
            ["cancelled", bookingId]
        );

        await client.query(
            `
            UPDATE events
            SET available_seats = available_seats + $1, updated_at = NOW()
            WHERE id = $2;
            `,
            [result.rows[0].tickets_booked, result.rows[0].event_id]
        );

        await client.query("COMMIT");
        return result.rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

const bookingService = {
    createBookingIntoDB,
    getUserBookingsFromDB,
    cancelBookingInDB,
};
export default bookingService;
