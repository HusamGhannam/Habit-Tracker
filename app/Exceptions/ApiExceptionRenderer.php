<?php

namespace App\Exceptions;

use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Throwable;

final class ApiExceptionRenderer
{
    public function __invoke(Throwable $exception, Request $request): ?JsonResponse
    {
        if (! $request->is('api/v1/*')) {
            return null;
        }

        $status = match (true) {
            $exception instanceof AuthenticationException => 401,
            $exception instanceof HttpExceptionInterface => $exception->getStatusCode(),
            default => 500,
        };

        [$code, $message] = match ($status) {
            401 => ['UNAUTHENTICATED', 'Authentication required.'],
            403 => ['FORBIDDEN', 'This operation is forbidden.'],
            404 => ['RESOURCE_NOT_FOUND', 'The requested resource was not found.'],
            405 => ['METHOD_NOT_ALLOWED', 'This request method is not allowed.'],
            419 => ['CSRF_TOKEN_MISMATCH', 'The session token is missing or invalid.'],
            429 => ['RATE_LIMIT_EXCEEDED', 'Too many requests.'],
            503 => ['SERVICE_UNAVAILABLE', 'The service is temporarily unavailable.'],
            default => $status >= 500
                ? ['INTERNAL_SERVER_ERROR', 'An unexpected error occurred.']
                : ['REQUEST_FAILED', 'The request could not be completed.'],
        };

        return response()->json(
            ['error' => ['code' => $code, 'message' => $message]],
            $status,
            $exception instanceof HttpExceptionInterface ? $exception->getHeaders() : [],
        );
    }
}
