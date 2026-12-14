import { accountCall, forgotBody } from '@/lib/auth/account';

export const POST = (request: Request) => accountCall(request, 'forgot-password', forgotBody);
