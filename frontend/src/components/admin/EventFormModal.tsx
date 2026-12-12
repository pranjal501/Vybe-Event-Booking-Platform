import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { EventFormPayload } from '../../api/events';
import { EVENT_CATEGORIES, VybeEvent } from '../../types';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

const eventFormSchema = z.object({
  eventCode: z.string().trim().min(2, 'Event code is required (min 2 chars)').max(50),
  name: z.string().trim().min(3, 'Event name is required (min 3 chars)').max(150),
  category: z.enum(EVENT_CATEGORIES),
  venue: z.string().trim().min(3, 'Venue is required').max(200),
  date: z.string().min(1, 'Event date is required'),
  time: z.string().min(1, 'Event time is required'),
  ticketPrice: z.coerce.number().finite().min(0, 'Price must be >= 0').max(1000000),
  totalSeats: z.coerce.number().int('Must be a whole number').min(1, 'At least 1 seat').max(100000),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(5000),
  imageUrl: z.string().trim().url('Must be a valid image URL'),
});

type EventFormValues = z.infer<typeof eventFormSchema>;

interface EventFormModalProps {
  open: boolean;
  onClose: () => void;
  editingEvent: VybeEvent | null;
  onSubmitPayload: (payload: EventFormPayload) => Promise<void>;
  serverError: string | null;
}

function toLocalDateAndTime(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return { date, time };
}

export function EventFormModal({
  open,
  onClose,
  editingEvent,
  onSubmitPayload,
  serverError,
}: EventFormModalProps) {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      eventCode: '',
      name: '',
      category: 'Music',
      venue: '',
      date: '',
      time: '19:30',
      ticketPrice: 1499,
      totalSeats: 100,
      description: '',
      imageUrl:
        'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (editingEvent) {
      const { date, time } = toLocalDateAndTime(editingEvent.eventDateTime);
      reset({
        eventCode: editingEvent.eventCode,
        name: editingEvent.name,
        category: EVENT_CATEGORIES.includes(editingEvent.category as (typeof EVENT_CATEGORIES)[number])
          ? (editingEvent.category as (typeof EVENT_CATEGORIES)[number])
          : 'Music',
        venue: editingEvent.venue,
        date,
        time,
        ticketPrice: Number(editingEvent.ticketPrice),
        totalSeats: editingEvent.totalSeats,
        description: editingEvent.description,
        imageUrl: editingEvent.imageUrl,
      });
    } else {
      const defaultDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      reset({
        eventCode: '',
        name: '',
        category: 'Music',
        venue: '',
        date: defaultDate,
        time: '19:30',
        ticketPrice: 75,
        totalSeats: 150,
        description: '',
        imageUrl:
          'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80',
      });
    }
  }, [open, editingEvent, reset]);

  const submitForm = async (values: EventFormValues) => {
    setSubmitting(true);
    try {
      const eventDateTime = new Date(`${values.date}T${values.time}:00`).toISOString();
      await onSubmitPayload({
        eventCode: values.eventCode.trim(),
        name: values.name.trim(),
        category: values.category,
        venue: values.venue.trim(),
        eventDateTime,
        ticketPrice: values.ticketPrice,
        totalSeats: values.totalSeats,
        description: values.description.trim(),
        imageUrl: values.imageUrl.trim(),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingEvent ? 'Edit Event' : 'Create New Event'}
      description={
        editingEvent
          ? 'Update event schedule, pricing, or capacity.'
          : 'Publish a new live experience to the VYBE catalog.'
      }
      maxWidthClass="max-w-2xl"
    >
      {serverError && (
        <div
          role="alert"
          className="mb-4 rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-300"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(submitForm)} className="space-y-4 max-h-[72vh] overflow-y-auto pr-1" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ev-name" className="block text-xs font-medium text-[#A4A6AE] mb-1">
              Event Name
            </label>
            <input
              id="ev-name"
              type="text"
              {...register('name')}
              placeholder="Nocturne Electronic Night"
              className="h-10 w-full rounded-xl bg-[#101114] vybe-border px-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
            />
            {errors.name && <p className="mt-1 text-xs text-red-400">{errors.name.message}</p>}
          </div>

          <div>
            <label htmlFor="ev-code" className="block text-xs font-medium text-[#A4A6AE] mb-1">
              Unique Event Code
            </label>
            <input
              id="ev-code"
              type="text"
              {...register('eventCode')}
              placeholder="VYBE-MUS-901"
              className="h-10 w-full rounded-xl bg-[#101114] vybe-border px-3 font-mono text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
            />
            {errors.eventCode && (
              <p className="mt-1 text-xs text-red-400">{errors.eventCode.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ev-category" className="block text-xs font-medium text-[#A4A6AE] mb-1">
              Category
            </label>
            <select
              id="ev-category"
              {...register('category')}
              className="h-10 w-full rounded-xl bg-[#101114] vybe-border px-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
            >
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ev-venue" className="block text-xs font-medium text-[#A4A6AE] mb-1">
              Venue
            </label>
            <input
              id="ev-venue"
              type="text"
              {...register('venue')}
              placeholder="NSCI Dome, Mumbai"
              className="h-10 w-full rounded-xl bg-[#101114] vybe-border px-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
            />
            {errors.venue && <p className="mt-1 text-xs text-red-400">{errors.venue.message}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <label htmlFor="ev-date" className="block text-xs font-medium text-[#A4A6AE] mb-1">
              Date
            </label>
            <input
              id="ev-date"
              type="date"
              {...register('date')}
              className="h-10 w-full rounded-xl bg-[#101114] vybe-border px-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
            />
            {errors.date && <p className="mt-1 text-xs text-red-400">{errors.date.message}</p>}
          </div>

          <div>
            <label htmlFor="ev-time" className="block text-xs font-medium text-[#A4A6AE] mb-1">
              Time
            </label>
            <input
              id="ev-time"
              type="time"
              {...register('time')}
              className="h-10 w-full rounded-xl bg-[#101114] vybe-border px-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
            />
            {errors.time && <p className="mt-1 text-xs text-red-400">{errors.time.message}</p>}
          </div>

          <div>
            <label htmlFor="ev-price" className="block text-xs font-medium text-[#A4A6AE] mb-1">
              Price (INR ₹)
            </label>
            <input
              id="ev-price"
              type="number"
              step="0.01"
              min="0"
              {...register('ticketPrice')}
              className="h-10 w-full rounded-xl bg-[#101114] vybe-border px-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
            />
            {errors.ticketPrice && (
              <p className="mt-1 text-xs text-red-400">{errors.ticketPrice.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="ev-seats" className="block text-xs font-medium text-[#A4A6AE] mb-1">
              Total Seats
            </label>
            <input
              id="ev-seats"
              type="number"
              min="1"
              {...register('totalSeats')}
              className="h-10 w-full rounded-xl bg-[#101114] vybe-border px-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
            />
            {errors.totalSeats && (
              <p className="mt-1 text-xs text-red-400">{errors.totalSeats.message}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="ev-image" className="block text-xs font-medium text-[#A4A6AE] mb-1">
            Cover Image URL
          </label>
          <input
            id="ev-image"
            type="url"
            {...register('imageUrl')}
            placeholder="https://images.unsplash.com/..."
            className="h-10 w-full rounded-xl bg-[#101114] vybe-border px-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
          />
          {errors.imageUrl && (
            <p className="mt-1 text-xs text-red-400">{errors.imageUrl.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="ev-desc" className="block text-xs font-medium text-[#A4A6AE] mb-1">
            Description
          </label>
          <textarea
            id="ev-desc"
            rows={3}
            {...register('description')}
            placeholder="Describe the experience, lineup, and atmosphere..."
            className="w-full rounded-xl bg-[#101114] vybe-border p-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-red-400">{errors.description.message}</p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/[0.08]">
          <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={submitting}>
            {editingEvent ? 'Save Changes' : 'Create Event'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
