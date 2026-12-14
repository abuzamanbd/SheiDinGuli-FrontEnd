import { accountCall, resetBody } from '@/lib/auth/account';

export const POST = (request: Request) => accountCall(request, 'reset-password', resetBody);
