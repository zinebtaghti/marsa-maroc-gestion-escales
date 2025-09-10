import { TerminalDto } from "../../features/terminals/models/terminal.model";

// user-profile-dto.model.ts
export interface UserProfileDto {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  role?: string; // Correspond à UserProfileDto.Role (OPERATOR ou ADMINISTRATOR)
  enabled: boolean;
  profilePicture?: string;
  createdAt?: Date;
  updatedAt?: Date;
  profilePictureUrl?: string;
  profilePictureFilename?: string;
  assignedTerminalId?: number;
  assignedPortId?: number;
  assignedTerminalCode?: string;
  assignedTerminalName?: string;
  terminalCode?: string;
  terminalDesignation?: string;
  portCode?: string;
  portName?: string;
  portId?: number;
  terminalAssignedAt?: Date;
  assignedBy?: string;
  accessibleTerminals?: TerminalDto[];
}