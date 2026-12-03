import { TestimonialService } from '@/services/testimonial.service';
import { NextRequest, NextResponse } from 'next/server';

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
    const { id } = await context.params;
    const response = await TestimonialService.deleteImage(id);
    return NextResponse.json(response, { status: response.statusCode });
}
