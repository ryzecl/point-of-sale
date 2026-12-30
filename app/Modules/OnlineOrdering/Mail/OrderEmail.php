<?php

namespace App\Modules\OnlineOrdering\Mail;

use App\DTOs\Ordering\OrderDetailData;
use App\Enums\OrderStatus;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class OrderEmail extends Mailable
{
    public function __construct(
        protected readonly OrderDetailData $order,
        protected readonly OrderStatus $status,
        protected readonly string $storeName,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->title().' #'.$this->order->orderCode);
    }

    public function content(): Content
    {
        return new Content(view: 'online-ordering::mail.order', with: [
            'order' => $this->order,
            'storeName' => $this->storeName,
            'title' => $this->title(),
            'statusLabel' => match ($this->status) {
                OrderStatus::PENDING => 'Menunggu pembayaran',
                OrderStatus::SETTLEMENT => 'Pembayaran terkonfirmasi',
                OrderStatus::COOKED => 'Siap disajikan',
                OrderStatus::SERVED => 'Pesanan selesai',
                OrderStatus::CANCEL => 'Pesanan dibatalkan',
                OrderStatus::EXPIRE => 'Pesanan kedaluwarsa',
            },
            'historyUrl' => route('online-ordering.orders.index'),
        ]);
    }

    private function title(): string
    {
        return match ($this->status) {
            OrderStatus::PENDING => 'Pesanan diterima',
            OrderStatus::SETTLEMENT => 'Bukti pembayaran',
            OrderStatus::COOKED => 'Pesanan siap',
            OrderStatus::SERVED => 'Pesanan selesai',
            OrderStatus::CANCEL => 'Pesanan dibatalkan',
            OrderStatus::EXPIRE => 'Pesanan kedaluwarsa',
        };
    }
}
