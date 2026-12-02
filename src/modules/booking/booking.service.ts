import pool from "../../config/db";
import type { IBooking } from "./booking.interface";

const createBookingIntoDB = async (attendee_id: number, payload: IBooking) => {
    const {event_id, tickets_booked} = payload;
    
    const client = await pool.connect();
    try {
        await client.query(`BEGIN`);
        
        const eventResult = await client.query(`
            SELECT organizer_id, date, available_seats, price FROM events WHERE id = $1;
        `, [event_id]);

        if(eventResult.rowCount === 0)
            throw new Error("Event not found", {cause: {statusCode: 404}});
        else if(eventResult.rows[0].organizer_id === attendee_id)
            throw new Error("Organizers cannot book their own events)", {cause: {statusCode: 403}});
        
        const eventDate = new Date(eventResult.rows[0].date);

        if(eventDate < new Date())
            throw new Error("The event date has already passed", {cause: {statusCode: 400}});

        else if(eventResult.rows[0].available_seats < tickets_booked)
            throw new Error("Sold Out / Insufficient seats)", {cause: {statusCode: 400}});

        const totalPrice = Number(eventResult.rows[0].price) * tickets_booked
        const result = await client.query(`
            INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
            VALUES ($1, $2, $3, $4, $5) RETURNING *
        ;`, [event_id, attendee_id, tickets_booked, totalPrice, "confirmed"])

        await client.query(`
            UPDATE events SET available_seats = available_seats - $1, updated_at = NOW()
            WHERE id = $2;
        `, [tickets_booked , event_id]);

        await client.query(`COMMIT`);


        return result.rows[0]; 
    } catch (error) {
        await client.query("ROLLBACK"); 
        throw error;
    }  finally {
        client.release();               
    }
}
const getUserBookingsFromDB = async (userId : number) => {
    const result = await pool.query(`
        SELECT b.id, 
        json_build_object(
            'id', e.id,
            'title', e.title,
            'date', e.date,
            'location', e.location
        ) as event,
         b.tickets_booked,
         b.total_price,
         b.status,
         b.created_at
        FROM bookings b
        JOIN events e ON b.event_id = e.id 
        WHERE b.attendee_id = $1
        ORDER BY created_at DESC;
    `, [userId]);

    return result.rows; 
}

const cancelBookingInDB = async (bookingId: number, userId: number) => {
    const client = await pool.connect();
    try {
        await pool.query(`BEGIN`);
        const bookingResult = await client.query(`
            SELECT b.attendee_id, b.status, e.date FROM bookings b
            JOIN events e ON b.event_id = e.id WHERE b.id = $1;
        `, [bookingId]);

        if(bookingResult.rowCount === 0)
            throw new Error("Booking not found", {cause: {statusCode: 404}});
        
        const eventDate = new Date(bookingResult.rows[0].date);

        if(eventDate < new Date())
            throw new Error("Event already passed", {cause: {statusCode: 400}});

        else if(bookingResult.rows[0].attendee_id != userId)
            throw new Error("Booking belongs to another user", {cause: {statusCode: 403}});
        
        else if(bookingResult.rows[0].status === 'cancelled')
            throw new Error("Booking already cancelled", {cause: {statusCode: 409}});

        const result = await client.query(`
            UPDATE bookings SET status = $1, updated_at = NOW()
            WHERE id = $2 RETURNING *;
        `, ["cancelled", bookingId]);

        await client.query(`
            UPDATE events SET available_seats = available_seats + $1, updated_at = NOW()
            WHERE id = $2 RETURNING *;
        `, [result.rows[0].tickets_booked , result.rows[0].event_id]);

        await client.query(`COMMIT`);


        return result.rows[0]; 
    } catch (error) {
        await client.query("ROLLBACK"); 
        throw error;
    }  finally {
        client.release();               
    }
}

const bookingService = {
    createBookingIntoDB,
    getUserBookingsFromDB,
    cancelBookingInDB
}
export default bookingService;