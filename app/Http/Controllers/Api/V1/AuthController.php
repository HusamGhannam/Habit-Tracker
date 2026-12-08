<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Account\LoginRequest;
use App\Http\Requests\Account\RecoveryRequest;
use App\Http\Requests\Account\RegisterRequest;
use App\Http\Requests\Account\ResetPasswordRequest;
use App\Http\Resources\V1\UserResource;
use App\Services\AuthService;
use App\Services\PasswordRecoveryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

final class AuthController
{
    public function __construct(private AuthService $auth, private PasswordRecoveryService $passwords) {}

    public function register(RegisterRequest $request): JsonResponse
    {
        $profile = $this->auth->register(
            $request->validated('name'),
            $request->validated('email'),
            $request->validated('password'),
            $request->validated('timezone'),
        );

        return (new UserResource($profile))->response()->setStatusCode(201);
    }

    public function login(LoginRequest $request): UserResource
    {
        return new UserResource($this->auth->login($request->validated('email'), $request->validated('password')));
    }

    public function forgotPassword(RecoveryRequest $request): JsonResponse
    {
        $this->passwords->sendLink($request->validated('email'));

        return response()->json(['data' => ['message' => 'If the account exists, password reset instructions will be sent.']]);
    }

    public function resetPassword(ResetPasswordRequest $request): JsonResponse
    {
        $this->passwords->reset($request->validated());

        return response()->json(['data' => ['message' => 'Password reset.']]);
    }

    public function logout(Request $request): Response
    {
        $this->auth->logout($request->session());

        return response()->noContent();
    }
}
