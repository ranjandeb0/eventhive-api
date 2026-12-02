import type { Request, Response } from "express";
import eventService from "./event.service";
import sendResponse from '../../utils/sendResponse';

const createEvent = async (req: Request, res: Response) => {
    try {
        const result = await eventService.createEventIntoDB(req.user!.id,req.body);
        return sendResponse(res, {statusCode: 201, success: true, message: "Event created successfully", data: result});
    } catch (error : any) {
        return sendResponse(res, {statusCode: 400, success: false, message: error?.message || "validation failure", error: error})
    }
}
const getAllEvents = async (req: Request, res: Response) => {
    try {
        const searchString = req.query.search as string | undefined;
        const result = await eventService.getAllEventsFromDB(searchString);
        return sendResponse(res, {statusCode: 200, success: true, message: "Event retrieved successfully", data: result});
    } catch (error : any) {
        return sendResponse(res, {statusCode: 400, success: false, message: error?.message || "validation failure", error: error})
    }
}

const getSingleEventByID = async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        if(!id) return sendResponse(res, {statusCode: 400, success: false, message: "Id must be a number"})
        const result = await eventService.getSingleEventByIdFromDB(id);
        return sendResponse(res, {statusCode: 200, success: true, message: "Event retrieved successfully", data: result});
    } catch (error : any) {
        if(error?.cause?.statusCode === 404)
        return sendResponse(res, {statusCode: 404, success: false, message: error.message, error: error})
        else
        return sendResponse(res, {statusCode: 400, success: false, message: error?.message || "validation failure", error: error})
    }
}

const updateEvent = async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        if (!req.body || Object.keys(req.body).length === 0) return sendResponse(res, {statusCode: 400, success: true, message: "Request body cannot be empty"});
        else if(!id) return sendResponse(res, {statusCode: 400, success: false, message: "Id must be a number"})

        const result = await eventService.updateEventInDB(id,req.user!.id, req.body);
        return sendResponse(res, {statusCode: 200, success: true, message: "Event updated successfully", data: result});
    } catch (error : any) {
        if(error?.code === "23514" && error?.constraint === "valid_available_counts")
            return sendResponse(res, {statusCode: 400, success: false, message: "The new total is lower than the tickets already sold", error: error})
        else if(error?.cause?.statusCode)
            return sendResponse(res, {statusCode: error.cause.statusCode, success: false, message: error.message, error: error})
        else
            return sendResponse(res, {statusCode: 400, success: false, message: error?.message || "validation failure", error: error})
    }
}

const deleteEvent = async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        if(!id) return sendResponse(res, {statusCode: 400, success: false, message: "Id must be a number"})

        const result = await eventService.deleteEventFromDB(id,req.user!.id);
        return sendResponse(res, {statusCode: 200, success: true, message: "Event deleted successfully", data: result});
    } catch (error : any) {
        if(error?.cause?.statusCode)
        return sendResponse(res, {statusCode: error.cause.statusCode, success: false, message: error.message, error: error})
        else
        return sendResponse(res, {statusCode: 400, success: false, message: error?.message || "validation failure", error: error})
    }
}

const eventController = {
    createEvent,
    getAllEvents,
    getSingleEventByID,
    updateEvent,
    deleteEvent,
}
export default eventController;