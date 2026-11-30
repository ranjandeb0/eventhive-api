export type TResponse<T> = {
    statusCode: number,
    success: Boolean,
    message: string,
    data?: any,
    error?: any,
}