import fs from 'node:fs/promises';
import path from 'node:path';

export interface FileEntry {
  name: string;
  path: string;
  isDirectory: boolean;
}

/** Reads a directory and returns sorted entries (directories first, then files). */
export async function readDirectory(dirPath: string): Promise<FileEntry[]> {
  const entries = await fs.readdir(dirPath, { withFileTypes: true });
  const result: FileEntry[] = entries.map((entry) => ({
    name: entry.name,
    path: path.join(dirPath, entry.name),
    isDirectory: entry.isDirectory(),
  }));

  result.sort((a, b) => {
    if (a.isDirectory !== b.isDirectory) {
      return a.isDirectory ? -1 : 1;
    }
    return a.name.localeCompare(b.name);
  });

  return result;
}

export async function readTextFile(filePath: string): Promise<string> {
  return fs.readFile(filePath, 'utf-8');
}

export async function writeTextFile(filePath: string, content: string): Promise<void> {
  await fs.writeFile(filePath, content, 'utf-8');
}

export async function createNewFile(parentDir: string, fileName: string): Promise<string> {
  const targetPath = path.join(parentDir, fileName);
  await fs.writeFile(targetPath, '', { encoding: 'utf-8', flag: 'wx' });
  return targetPath;
}

export async function createNewFolder(parentDir: string, folderName: string): Promise<string> {
  const targetPath = path.join(parentDir, folderName);
  await fs.mkdir(targetPath, { recursive: false });
  return targetPath;
}
