"""Every API error is returned as {"code": "...", "message": "..."}."""

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from starlette.exceptions import HTTPException

logger = logging.getLogger(__name__)

ERROR_CODES = {
    400: "bad_request",
    401: "unauthorized",
    403: "forbidden",
    404: "not_found",
    405: "method_not_allowed",
    409: "conflict",
    422: "validation_error",
    500: "internal_error",
    503: "service_unavailable",
}


class ErrorResponse(BaseModel):
    code: str
    message: str


def error_responses(*status_codes: int) -> dict:
    """Describe the errors an endpoint can return, for the API docs."""
    return {
        status_code: {
            "model": ErrorResponse,
            "description": ERROR_CODES[status_code],
        }
        for status_code in status_codes
    }


def error_response(
    status_code: int,
    message: str,
    headers: dict[str, str] | None = None,
) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content={
            "code": ERROR_CODES.get(status_code, "error"),
            "message": message,
        },
        headers=headers,
    )


async def handle_http_error(request: Request, exc: HTTPException):
    return error_response(exc.status_code, str(exc.detail), exc.headers)


async def handle_validation_error(
    request: Request,
    exc: RequestValidationError,
):
    # Only the location and reason: the submitted value is never echoed back.
    message = "; ".join(
        f"{'.'.join(str(part) for part in error['loc'])}: {error['msg']}"
        for error in exc.errors()
    )
    return error_response(422, message)


async def handle_unexpected_errors(request: Request, call_next):
    try:
        return await call_next(request)
    except Exception:
        logger.exception(
            "Unhandled error on %s %s", request.method, request.url.path
        )
        return error_response(500, "An unexpected error occurred")


def register_error_handlers(app: FastAPI) -> None:
    """Call before adding CORSMiddleware, so 500 responses get CORS headers."""
    app.add_exception_handler(HTTPException, handle_http_error)
    app.add_exception_handler(RequestValidationError, handle_validation_error)
    app.middleware("http")(handle_unexpected_errors)
