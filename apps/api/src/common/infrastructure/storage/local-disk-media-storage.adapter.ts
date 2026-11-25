import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MAX_AVATAR_IMAGE_BYTES } from '@alex-joyeria/shared-schemas';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import sharp from 'sharp';
import {
  MediaFolder,
  MediaStoragePort,
  SaveImageInput,
} from '../../application/ports/media-storage.port';
import {
  NotFoundDomainException,
  ValidationDomainException,
} from '../../domain/domain.exception';
import { generateUuidV7 } from '../../domain/uuid';

const SAFE_WEBP_FILENAME_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/;
const SAFE_RELATIVE_PATH_REGEX =
  /^(jewels|avatars)\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/;

function hasValidImageMagicBytes(buffer: Buffer): boolean {
  if (buffer.length < 12) {
    return false;
  }

  const isJpeg =
    buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (isJpeg) {
    return true;
  }

  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;
  if (isPng) {
    return true;
  }

  const isRiff =
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46;
  const isWebp =
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50;
  return isRiff && isWebp;
}

@Injectable()
export class LocalDiskMediaStorageAdapter extends MediaStoragePort {
  private readonly rootDir: string;

  constructor(configService: ConfigService) {
    super();
    const configured =
      configService.get<string>('LOCAL_STORAGE_PATH') ?? './uploads';
    this.rootDir = path.resolve(configured);
  }

  async saveImage(input: SaveImageInput): Promise<string> {
    if (!input.buffer || input.buffer.length === 0) {
      throw new ValidationDomainException('El archivo de imagen está vacío');
    }
    const maxAllowedBytes = input.maxSizeBytes ?? MAX_AVATAR_IMAGE_BYTES;
    if (input.buffer.length > maxAllowedBytes) {
      const limitMb = Math.round((maxAllowedBytes / (1024 * 1024)) * 10) / 10;
      throw new ValidationDomainException(
        `La imagen supera el tamaño máximo permitido de ${limitMb} MB`,
      );
    }
    if (!hasValidImageMagicBytes(input.buffer)) {
      throw new ValidationDomainException(
        'Formato de imagen no válido. Solo se permiten archivos JPG, PNG o WebP',
      );
    }

    const folderDir = path.resolve(this.rootDir, input.folder);
    await fs.mkdir(folderDir, { recursive: true });

    const filename = `${generateUuidV7()}.webp`;
    const targetPath = this.resolveWithinBase(folderDir, filename);

    let sanitizedBuffer: Buffer;
    try {
      sanitizedBuffer = await sharp(input.buffer)
        .rotate()
        .resize({
          width: input.maxDimension,
          height: input.maxDimension,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: input.quality ?? 85 })
        .toBuffer();
    } catch {
      throw new ValidationDomainException(
        'No fue posible procesar la imagen proporcionada',
      );
    }

    await fs.writeFile(targetPath, sanitizedBuffer);
    return `${input.folder}/${filename}`;
  }

  async deleteImage(relativePath: string): Promise<void> {
    if (!SAFE_RELATIVE_PATH_REGEX.test(relativePath)) {
      return;
    }
    const targetPath = this.resolveWithinBase(this.rootDir, relativePath);
    try {
      await fs.unlink(targetPath);
    } catch (error) {
      const nodeError = error as NodeJS.ErrnoException;
      if (nodeError.code !== 'ENOENT') {
        throw error;
      }
    }
  }

  async getImageBuffer(folder: MediaFolder, filename: string): Promise<Buffer> {
    if (
      (folder !== 'jewels' && folder !== 'avatars') ||
      !SAFE_WEBP_FILENAME_REGEX.test(filename)
    ) {
      throw new NotFoundDomainException('Archivo multimedia no encontrado');
    }

    const folderDir = path.resolve(this.rootDir, folder);
    const targetPath = this.resolveWithinBase(folderDir, filename);
    try {
      return await fs.readFile(targetPath);
    } catch (error) {
      const nodeError = error as NodeJS.ErrnoException;
      if (nodeError.code === 'ENOENT') {
        throw new NotFoundDomainException('Archivo multimedia no encontrado');
      }
      throw error;
    }
  }

  private resolveWithinBase(baseDir: string, relativeTarget: string): string {
    const resolved = path.resolve(baseDir, relativeTarget);
    const normalizedBase = baseDir.endsWith(path.sep)
      ? baseDir
      : `${baseDir}${path.sep}`;
    if (!resolved.startsWith(normalizedBase)) {
      throw new ValidationDomainException('Ruta de archivo inválida');
    }
    return resolved;
  }
}
