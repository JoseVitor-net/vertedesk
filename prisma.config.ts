import { definePrismaConfig } from '@prisma/cli';

export default definePrismaConfig({
  schemas: ['./packages/prisma/schema.prisma'],
});