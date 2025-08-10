import { NextRequest, NextResponse } from 'next/server'
import { signUpSchema } from '@/lib/validations'
import { createUser, getUserByEmail } from '@/lib/auth'
import { ApiResponse } from '@/lib/types'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    const validatedFields = signUpSchema.safeParse(body)
    if (!validatedFields.success) {
      return NextResponse.json<ApiResponse>({
        success: false,
        error: 'Invalid input data',
        message: validatedFields.error.errors[0]?.message || 'Validation failed',
      }, { status: 400 })
    }

    const { email, password, name } = validatedFields.data

    // Check if user already exists
    const existingUser = await getUserByEmail(email)
    if (existingUser) {
      return NextResponse.json<ApiResponse>({
        success: false,
        error: 'User already exists',
        message: 'A user with this email already exists',
      }, { status: 409 })
    }

    // Create new user
    const user = await createUser(email, password, name)

    return NextResponse.json<ApiResponse>({
      success: true,
      data: user,
      message: 'User created successfully',
    }, { status: 201 })

  } catch (error) {
    console.error('Signup error:', error)
    return NextResponse.json<ApiResponse>({
      success: false,
      error: 'Internal server error',
      message: 'Something went wrong. Please try again.',
    }, { status: 500 })
  }
}
