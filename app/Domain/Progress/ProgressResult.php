<?php

namespace App\Domain\Progress;

use App\Domain\Periods\TrackingPeriod;
use Brick\Math\BigDecimal;
use Brick\Math\BigRational;

final readonly class ProgressResult
{
    public function __construct(
        public TrackingPeriod $period,
        public BigDecimal $amount,
        public BigDecimal $target,
        public BigDecimal $remaining,
        public BigRational $percentage,
        public BigRational $normalizedPercentage,
        public ProgressStatus $status,
    ) {}

    public function participated(): bool
    {
        return $this->amount->isPositive();
    }

    public function achieved(): bool
    {
        return $this->status === ProgressStatus::Completed || $this->status === ProgressStatus::Exceeded;
    }
}
