import pool from "../../config/db";
import type { IEvent } from "./event.interface";
import { AppError, type ApiErrorDetail } from "../../utils/AppError";

const isValidDateInput = (value: unknown): value is string => {
    if (typeof value !== "string" || !value.trim()) return false;
    return !Number.isNaN(new Date(value).getTime());
};

const validateCreateEvent = (payload: IEvent) => {
    const errors: ApiErrorDetail[] = [];

    if (!payload || typeof payload !== "object") {
        throw new AppError(400, "Validation Error", [{ message: "Request body is required" }]);
    }
    if (!payload.title || typeof payload.title !== "string" || !payload.title.trim()) {
        errors.push({ field: "title", message: "Title is required" });
    }
    if (!payload.description || typeof payload.description !== "string" || !payload.description.trim()) {
        errors.push({ field: "description", message: "Description is required" });
    }
    if (!payload.category || typeof payload.category !== "string" || !payload.category.trim()) {
        errors.push({ field: "category", message: "Category is required" });
    }
    if (!isValidDateInput(payload.date)) {
        errors.push({ field: "date", message: "Valid date is required" });
    }
    if (!payload.location || typeof payload.location !== "string" || !payload.location.trim()) {
        errors.push({ field: "location", message: "Location is required" });
    }
    if (typeof payload.total_seats !== "number" || !Number.isInteger(payload.total_seats) || payload.total_seats <= 0) {
        errors.push({ field: "total_seats", message: "total_seats must be a positive integer" });
    }
    if (typeof payload.price !== "number" || !Number.isFinite(payload.price) || payload.price < 0) {
        errors.push({ field: "price", message: "price must be 0 or greater" });
    }

    if (errors.length > 0) {
        throw new AppError(400, "Validation Error", errors);
    }
};

const createEventIntoDB = async (organizerId: number, payload: IEvent) => {
    validateCreateEvent(payload);

    const { title, description, category, date, location, total_seats, price } = payload;
    const result = await pool.query(
        `
        INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
        VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
        RETURNING *;
        `,
        [title.trim(), description.trim(), category.trim(), date, location.trim(), total_seats, price, organizerId]
    );

    return result.rows[0];
};

const getAllEventsFromDB = async (search?: string) => {
    if (search && search.trim()) {
        const result = await pool.query(
            `
            SELECT * FROM events
            WHERE title ILIKE $1 OR description ILIKE $1
            ORDER BY created_at DESC;
            `,
            [`%${search.trim()}%`]
        );
        return result.rows;
    }

    const result = await pool.query(`
        SELECT * FROM events
        ORDER BY created_at DESC;
    `);

    return result.rows;
};

const getSingleEventByIdFromDB = async (id: number) => {
    const result = await pool.query(
        `
        SELECT e.*,
        json_build_object(
            'id', u.id,
            'name', u.name,
            'email', u.email
        ) AS organizer
        FROM events e
        JOIN users u ON e.organizer_id = u.id
        WHERE e.id = $1;
        `,
        [id]
    );

    if (result.rowCount === 0) {
        throw new AppError(404, "Event not found");
    }

    const { created_at, updated_at, ...rest } = result.rows[0];
    return { ...rest, created_at, updated_at };
};

const updateEventInDB = async (eventId: number, userId: number, payload: Partial<IEvent>) => {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        const eventResult = await client.query(
            `SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE;`,
            [eventId]
        );

        if (eventResult.rowCount === 0) {
            throw new AppError(404, "Event not found");
        }

        if (eventResult.rows[0].organizer_id !== userId) {
            throw new AppError(403, "Only the owner can update event information");
        }

        const setClauses: string[] = [];
        const values: unknown[] = [];
        const errors: ApiErrorDetail[] = [];

        const pushField = (column: string, value: unknown) => {
            values.push(value);
            setClauses.push(`${column} = $${values.length}`);
        };

        if (payload.title !== undefined) {
            if (typeof payload.title !== "string" || !payload.title.trim()) {
                errors.push({ field: "title", message: "Title must be a non-empty string" });
            } else {
                pushField("title", payload.title.trim());
            }
        }
        if (payload.description !== undefined) {
            if (typeof payload.description !== "string" || !payload.description.trim()) {
                errors.push({ field: "description", message: "Description must be a non-empty string" });
            } else {
                pushField("description", payload.description.trim());
            }
        }
        if (payload.category !== undefined) {
            if (typeof payload.category !== "string" || !payload.category.trim()) {
                errors.push({ field: "category", message: "Category must be a non-empty string" });
            } else {
                pushField("category", payload.category.trim());
            }
        }
        if (payload.date !== undefined) {
            if (!isValidDateInput(payload.date)) {
                errors.push({ field: "date", message: "Valid date is required" });
            } else {
                pushField("date", payload.date);
            }
        }
        if (payload.location !== undefined) {
            if (typeof payload.location !== "string" || !payload.location.trim()) {
                errors.push({ field: "location", message: "Location must be a non-empty string" });
            } else {
                pushField("location", payload.location.trim());
            }
        }
        if (payload.price !== undefined) {
            if (typeof payload.price !== "number" || !Number.isFinite(payload.price) || payload.price < 0) {
                errors.push({ field: "price", message: "price must be 0 or greater" });
            } else {
                pushField("price", payload.price);
            }
        }
        if (payload.total_seats !== undefined) {
            if (typeof payload.total_seats !== "number" || !Number.isInteger(payload.total_seats) || payload.total_seats <= 0) {
                errors.push({ field: "total_seats", message: "total_seats must be a positive integer" });
            } else {
                const soldResult = await client.query(
                    `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold FROM bookings WHERE event_id = $1 AND status = 'confirmed';`,
                    [eventId]
                );
                const sold = soldResult.rows[0].sold as number;
                const newAvailableSeats = payload.total_seats - sold;
                if (newAvailableSeats < 0) {
                    throw new AppError(400, "The new total is lower than the tickets already sold");
                }
                pushField("total_seats", payload.total_seats);
                pushField("available_seats", newAvailableSeats);
            }
        }

        if (errors.length > 0) {
            throw new AppError(400, "Validation Error", errors);
        }

        if (setClauses.length === 0) {
            throw new AppError(400, "At least one updatable field is required");
        }

        setClauses.push("updated_at = NOW()");
        values.push(eventId);

        const result = await client.query(
            `UPDATE events SET ${setClauses.join(", ")} WHERE id = $${values.length} RETURNING *;`,
            values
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

const deleteEventFromDB = async (eventId: number, userId: number) => {
    const eventResult = await pool.query(
        `SELECT organizer_id FROM events WHERE id = $1;`,
        [eventId]
    );

    if (eventResult.rowCount === 0) {
        throw new AppError(404, "Event not found");
    }

    if (eventResult.rows[0].organizer_id !== userId) {
        throw new AppError(403, "Only the owner can delete this event");
    }

    const bookingsResult = await pool.query(
        `SELECT COUNT(*)::int AS confirmed_bookings FROM bookings WHERE event_id = $1 AND status = 'confirmed';`,
        [eventId]
    );

    if (bookingsResult.rows[0].confirmed_bookings > 0) {
        throw new AppError(400, "This event has confirmed bookings");
    }

    await pool.query(`DELETE FROM events WHERE id = $1;`, [eventId]);
    return null;
};

const eventService = {
    createEventIntoDB,
    getAllEventsFromDB,
    getSingleEventByIdFromDB,
    updateEventInDB,
    deleteEventFromDB,
};
export default eventService;
