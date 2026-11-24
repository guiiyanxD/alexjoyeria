import {
  Controller,
  Get,
  Header,
  Param,
  StreamableFile,
} from '@nestjs/common';
import { MediaFolder, MediaStoragePort } from '../../application/ports/media-storage.port';
import { NotFoundDomainException } from '../../domain/domain.exception';
import { Public } from './auth-decorators';

@Public()
@Controller('media')
export class MediaController {
  constructor(private readonly mediaStorage: MediaStoragePort) {}

  @Get(':folder/:filename')
  @Header('Content-Type', 'image/webp')
  @Header('X-Content-Type-Options', 'nosniff')
  @Header('Cache-Control', 'public, max-age=31536000, immutable')
  async getImage(
    @Param('folder') folder: string,
    @Param('filename') filename: string,
  ): Promise<StreamableFile> {
    if (folder !== 'jewels' && folder !== 'avatars') {
      throw new NotFoundDomainException('Archivo multimedia no encontrado');
    }
    const buffer = await this.mediaStorage.getImageBuffer(
      folder as MediaFolder,
      filename,
    );
    return new StreamableFile(buffer);
  }
}
