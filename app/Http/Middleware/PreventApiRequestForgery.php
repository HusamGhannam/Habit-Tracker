<?php

namespace App\Http\Middleware;

use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Cookie\CookieValuePrefix;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;

final class PreventApiRequestForgery extends PreventRequestForgery
{
    protected function hasValidOrigin($request)
    {
        // The API contract requires a matching session token even for same-origin writes.
        return false;
    }

    protected function getTokenFromRequest($request)
    {
        $header = $request->header('X-XSRF-TOKEN');
        if (! is_string($header)) {
            return null;
        }

        try {
            $token = $this->encrypter->decrypt($header, self::serialized());

            return is_string($token) ? CookieValuePrefix::remove($token) : null;
        } catch (DecryptException) {
            return null;
        }
    }
}
