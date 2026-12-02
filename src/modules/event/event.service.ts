import pool from "../../config/db";
import type { IEvent } from "./event.interface";

const createEventIntoDB = async (organizerId: number, payload: IEvent) => {
    const {title, description, category, date, location, total_seats, price} = payload;
    const result = await pool.query(`
        INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
        VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8) RETURNING *
    ;`, [title, description, category, date, location, total_seats, price,organizerId])

    return result.rows[0];
}
const getAllEventsFromDB = async (search?: string) => {
    if (search) {
        const result = await pool.query(
        `
            SELECT * FROM events
            WHERE title ILIKE $1 OR description ILIKE $1
            ORDER BY created_at DESC;
        `,
        [`%${search}%`]
        );
        return result.rows;
    }
    const result = await pool.query(`
        SELECT * FROM events
        ORDER BY created_at DESC;
    `);

    return result.rows; 
}

const getSingleEventByIdFromDB = async (id: number) => {
    
    const result = await pool.query(`
        SELECT e.*,
        json_build_object(
            'id', u.id,
            'name', u.name,
            'email', u.email
        ) AS organizer
        FROM events e
        JOIN users u ON e.organizer_id = u.id
        WHERE e.id = $1;
    `, [id]);

    if(result.rowCount === 0)
        throw new Error("Event not found", {cause: {statusCode: 404}});

    const { created_at, updated_at, ...rest } = result.rows[0];
    return {...rest, created_at, updated_at}; 
}

const updateEventInDB = async (eventId: number, userId: number, payload: Partial<IEvent>) => {
    const organizerResult = await pool.query(`
        SELECT organizer_id FROM events WHERE id = $1;
    `, [eventId]);

    if(organizerResult.rowCount === 0)
        throw new Error("Event not found", {cause: {statusCode: 404}});

    if(organizerResult.rows[0].organizer_id != userId)
        throw new Error("Only the owner can update event information", {cause: {statusCode: 403}});

    const {title, description, category, date, location, total_seats, price} = payload;
    const result = await pool.query(`
        UPDATE events SET
        title=COALESCE($1, title),
        description=COALESCE($2, description),
        category=COALESCE($3, category),
        date=COALESCE($4, date),
        location=COALESCE($5, location),
        total_seats=COALESCE($6, total_seats),
        available_seats=available_seats+COALESCE($6, total_seats)-total_seats,
        price= COALESCE($7, price),
        updated_at = NOW()
        WHERE id = $8 RETURNING *;
    `, [title, description, category, date, location, total_seats, price, eventId]);

    if(result.rowCount === 0)
        throw new Error("Event not found", {cause: {statusCode: 404}});

    return result.rows[0]; 
}

const deleteEventFromDB = async (eventId: number, userId: number) => {
    const organizerResult = await pool.query(`
        SELECT e.organizer_id, COUNT(b.id) FILTER (WHERE b.status ='confirmed') as confirmed_bookings FROM events e 
        JOIN bookings b ON e.id = b.event_id WHERE e.id = $1 GROUP BY e.organizer_id;
    `, [eventId]);
    if(organizerResult.rowCount === 0)
        throw new Error("Event not found", {cause: {statusCode: 404}});
    else if(organizerResult.rows[0].organizer_id != userId)
        throw new Error("Only the owner can delete this event", {cause: {statusCode: 403}});
    else if(organizerResult.rows[0].confirmed_bookings != 0)
        throw new Error("This event has confirmed bookings", {cause: {statusCode: 400}});

    const result = await pool.query(`
        DELETE FROM events
        WHERE id = $1;
    `, [eventId]);

    return null; 
}

const eventService = {
    createEventIntoDB,
    getAllEventsFromDB,
    getSingleEventByIdFromDB,
    updateEventInDB,
    deleteEventFromDB,
}
export default eventService;