import type { NextFunction, Request, Response } from "express";
import eventService from "./event.service";
import sendResponse from "../../utils/sendResponse";
import { AppError } from "../../utils/AppError";

const parsePositiveId = (rawId: string | string[] | undefined): number => {
    const idStr = Array.isArray(rawId) ? rawId[0] : rawId;
    const id = Number(idStr);
    if (!idStr || !Number.isInteger(id) || id <= 0) {
        throw new AppError(400, "Id must be a positive integer");
    }
    return id;
};

const createEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await eventService.createEventIntoDB(req.user!.id, req.body);
        return sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "Event created successfully",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

const getAllEvents = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const searchString = typeof req.query.search === "string" ? req.query.search : undefined;
        const result = await eventService.getAllEventsFromDB(searchString);
        return sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Events retrieved successfully",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

const getSingleEventByID = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = parsePositiveId(req.params.id);
        const result = await eventService.getSingleEventByIdFromDB(id);
        return sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event retrieved successfully",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

const updateEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = parsePositiveId(req.params.id);
        if (!req.body || typeof req.body !== "object" || Object.keys(req.body).length === 0) {
            throw new AppError(400, "Request body cannot be empty");
        }

        const result = await eventService.updateEventInDB(id, req.user!.id, req.body);
        return sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event updated successfully",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

const deleteEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = parsePositiveId(req.params.id);
        const result = await eventService.deleteEventFromDB(id, req.user!.id);
        return sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event deleted successfully",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

const eventController = {
    createEvent,
    getAllEvents,
    getSingleEventByID,
    updateEvent,
    deleteEvent,
};
export default eventController;
