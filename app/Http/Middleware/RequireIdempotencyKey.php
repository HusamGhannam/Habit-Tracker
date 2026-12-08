<?php

namespace App\Http\Middleware;

use App\Exceptions\ApiProblem;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

final class RequireIdempotencyKey
{
    public function handle(Request $request, Closure $next): Response
    {
        $headers = $request->headers->all('Idempotency-Key');
        if (count($headers) !== 1 || ! Str::isUuid($headers[0])) {
            throw new ApiProblem(400, 'IDEMPOTENCY_KEY_REQUIRED', 'Send exactly one UUID Idempotency-Key header.');
        }

        $request->attributes->set('idempotency_key', strtolower($headers[0]));

        return $next($request);
    }
}
