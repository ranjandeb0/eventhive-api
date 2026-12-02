import type { Request, Response } from "express";
import bookingService from "./booking.service";
import sendResponse from '../../utils/sendResponse';

const createBooking = async (req: Request, res: Response) => {
    try {
        const result = await bookingService.createBookingIntoDB(req.user!.id,req.body);
        return sendResponse(res, {statusCode: 201, success: true, message: "Tickets booked successfully", data: result});
    } catch (error : any) {
        if(error?.cause?.statusCode)
            return sendResponse(res, {statusCode: error.cause.statusCode, success: false, message: error.message, error: error})
        else
            return sendResponse(res, {statusCode: 400, success: false, message: error?.message || "validation failure", error: error})
    }
}
const getUserBookings = async (req: Request, res: Response) => {
    try {
        const result = await bookingService.getUserBookingsFromDB(req.user!.id);
        return sendResponse(res, {statusCode: 200, success: true, message: "Bookings retrieved successfully", data: result});
    } catch (error : any) {
        if(error?.cause?.statusCode)
            return sendResponse(res, {statusCode: error.cause.statusCode, success: false, message: error.message, error: error})
        else
            return sendResponse(res, {statusCode: 400, success: false, message: error?.message || "validation failure", error: error})
    }
}

const cancelBooking = async (req: Request, res: Response) => {
    try {
        const bookingId = Number(req.params.id);
        if(!bookingId) return sendResponse(res, {statusCode: 400, success: false, message: "Booking Id must be a number"})
            
        const result = await bookingService.cancelBookingInDB(bookingId, req.user!.id);
        return sendResponse(res, {statusCode: 201, success: true, message: "Booking cancelled successfully", data: result});

    } catch (error : any) {
        if(error?.cause?.statusCode)
            return sendResponse(res, {statusCode: error.cause.statusCode, success: false, message: error.message, error: error})
        else
            return sendResponse(res, {statusCode: 400, success: false, message: error?.message || "validation failure", error: error})
    }
}

const bookingController = {
    createBooking,
    getUserBookings,
    cancelBooking,
}
export default bookingController;