import {
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  Min,
} from 'class-validator';
import { HandlerType } from '../enums/handler-type.enum.js';
import { ClassConstructor } from 'class-transformer';

export class SendEmailPayload {
  @IsEmail()
  to: string;

  @IsString()
  @IsNotEmpty()
  subject: string;

  @IsString()
  @IsNotEmpty()
  body: string;
}

export class HttpRequestPayload {
  @IsUrl()
  url: string;

  @IsIn(['GET', 'POST', 'PUT', 'DELETE'])
  method: string;

  @IsOptional()
  @IsObject()
  headers?: Record<string, string>;

  @IsOptional()
  @IsInt()
  @Min(100)
  @Max(30000)
  timeoutMs?: number;
}

export class LogPayload {
  @IsString()
  @IsNotEmpty()
  log: string;
}

export const PAYLOAD_DTOS: Record<HandlerType, ClassConstructor<object>> = {
  [HandlerType.SEND_EMAIL]: SendEmailPayload,
  [HandlerType.HTTP_REQUEST]: HttpRequestPayload,
  [HandlerType.LOG]: LogPayload,
};
