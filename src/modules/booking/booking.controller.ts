import type { NextFunction, Request, Response } from "express";
import bookingService from "./booking.service";
import sendResponse from "../../utils/sendResponse";
import { AppError } from "../../utils/AppError";

const parsePositiveId = (rawId: string | string[] | undefined): number => {
    const idStr = Array.isArray(rawId) ? rawId[0] : rawId;
    const id = Number(idStr);
    if (!idStr || !Number.isInteger(id) || id <= 0) {
        throw new AppError(400, "Booking Id must be a positive integer");
    }
    return id;
};

const createBooking = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await bookingService.createBookingIntoDB(req.user!.id, req.body);
        return sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "Tickets booked successfully",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

const getUserBookings = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await bookingService.getUserBookingsFromDB(req.user!.id);
        return sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Bookings retrieved successfully",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

const cancelBooking = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const bookingId = parsePositiveId(req.params.id);
        const result = await bookingService.cancelBookingInDB(bookingId, req.user!.id);
        return sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Booking cancelled successfully",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

const bookingController = {
    createBooking,
    getUserBookings,
    cancelBooking,
};
export default bookingController;
