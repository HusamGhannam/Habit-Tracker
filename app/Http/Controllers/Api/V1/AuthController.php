<?php

namespace App\Http\Controllers\Api\V1;

use App\Services\AuthService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

final class AuthController
{
    public function __construct(private AuthService $auth) {}

    public function logout(Request $request): Response
    {
        $this->auth->logout($request->session());

        return response()->noContent();
    }
}
