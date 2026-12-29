import { NotFoundException, ParseUUIDPipe } from '@nestjs/common';

/** Parses an id route parameter. A malformed id can't match anything, so it gets the same 404 as an unknown one. */
export function uuidParam(notFoundMessage: string): ParseUUIDPipe {
  return new ParseUUIDPipe({
    exceptionFactory: () => new NotFoundException(notFoundMessage),
  });
}
