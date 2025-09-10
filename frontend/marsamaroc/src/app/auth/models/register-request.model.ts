export interface RegisterRequest {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  password: string;
  role: 'OPERATOR' | 'ADMINISTRATOR';
  assignedTerminalId: number; // ⬅️ REQUIRED TERMINAL ID FIELD
}