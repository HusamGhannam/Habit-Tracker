<?php

namespace App\Http\Resources\V1;

use App\DTOs\AccountProfile;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class UserResource extends JsonResource
{
    public function __construct(AccountProfile $profile)
    {
        parent::__construct($profile);
    }

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->resource->user->id,
            'name' => $this->resource->user->name,
            'email' => $this->resource->user->email,
            'timezone' => $this->resource->timezone,
            'version' => $this->resource->user->version,
        ];
    }
}
