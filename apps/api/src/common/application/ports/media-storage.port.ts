export type MediaFolder = 'jewels' | 'avatars';

export interface SaveImageInput {
  buffer: Buffer;
  folder: MediaFolder;
  maxDimension: number;
  maxSizeBytes?: number;
  quality?: number;
}

export abstract class MediaStoragePort {
  abstract saveImage(input: SaveImageInput): Promise<string>;
  abstract deleteImage(relativePath: string): Promise<void>;
  abstract getImageBuffer(
    folder: MediaFolder,
    filename: string,
  ): Promise<Buffer>;
}
