import type { components } from '@/lib/api/generated/schema';

export type UserProfile = components['schemas']['User'];
export type ApiMeta = components['schemas']['Meta'];

export interface LoginPayload {
    email: string;
    password: string;
}

export interface RegisterPayload {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
    timezone: string;
}

export interface ForgotPasswordPayload {
    email: string;
}

export interface ResetPasswordPayload {
    email: string;
    token: string;
    password: string;
    password_confirmation: string;
}

export interface UserResponse {
    data: UserProfile;
    meta?: ApiMeta;
}

export interface MessageResponse {
    data: {
        message: string;
    };
    meta?: ApiMeta;
}
