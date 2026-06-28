import { IsNotEmpty, IsString } from 'class-validator';

export class ViewDocumentDto {
  @IsString()
  @IsNotEmpty()
  token: string;
}
