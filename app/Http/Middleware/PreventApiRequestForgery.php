<?php

namespace App\Http\Middleware;

use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;

final class PreventApiRequestForgery extends PreventRequestForgery
{
    protected function hasValidOrigin($request)
    {
        // The API contract requires a matching session token even for same-origin writes.
        return false;
    }
}
