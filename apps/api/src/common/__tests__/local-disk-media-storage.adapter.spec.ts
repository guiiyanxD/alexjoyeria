import { ConfigService } from '@nestjs/config';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import sharp from 'sharp';
import {
  NotFoundDomainException,
  ValidationDomainException,
} from '../domain/domain.exception';
import { LocalDiskMediaStorageAdapter } from '../infrastructure/storage/local-disk-media-storage.adapter';

describe('LocalDiskMediaStorageAdapter', () => {
  let tempDir: string;
  let adapter: LocalDiskMediaStorageAdapter;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'alex-joyeria-media-'));
    const configService = new ConfigService({
      LOCAL_STORAGE_PATH: tempDir,
    });
    adapter = new LocalDiskMediaStorageAdapter(configService);
  });

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it('rejects non-image payloads even if disguised', async () => {
    const fakeBuffer = Buffer.from('<html><script>alert(1)</script></html>');
    await expect(
      adapter.saveImage({
        buffer: fakeBuffer,
        folder: 'jewels',
        maxDimension: 1200,
      }),
    ).rejects.toThrow(ValidationDomainException);
  });

  it('rejects payloads exceeding 5 MB', async () => {
    const oversized = Buffer.alloc(5 * 1024 * 1024 + 10, 0xff);
    await expect(
      adapter.saveImage({
        buffer: oversized,
        folder: 'jewels',
        maxDimension: 1200,
      }),
    ).rejects.toThrow(ValidationDomainException);
  });

  it('sanitizes valid PNG to WebP, serves it, and prevents path traversal', async () => {
    const pngBuffer = await sharp({
      create: {
        width: 100,
        height: 100,
        channels: 3,
        background: { r: 221, g: 190, b: 120 },
      },
    })
      .png()
      .toBuffer();

    const relativePath = await adapter.saveImage({
      buffer: pngBuffer,
      folder: 'jewels',
      maxDimension: 1200,
    });

    expect(relativePath).toMatch(/^jewels\/[0-9a-f-]+\.webp$/);
    const filename = path.basename(relativePath);
    const readBack = await adapter.getImageBuffer('jewels', filename);
    expect(readBack.subarray(0, 4).toString('ascii')).toBe('RIFF');
    expect(readBack.subarray(8, 12).toString('ascii')).toBe('WEBP');

    await expect(
      adapter.getImageBuffer('jewels', '../../etc/passwd'),
    ).rejects.toThrow(NotFoundDomainException);

    await adapter.deleteImage(relativePath);
    await expect(adapter.getImageBuffer('jewels', filename)).rejects.toThrow(
      NotFoundDomainException,
    );
  });
});
