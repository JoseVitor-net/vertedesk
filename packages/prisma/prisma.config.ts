import { definePrismaConfig } from '@prisma/nextjs';

export default definePrismaConfig({
  schemas: ['./schema.prisma'],
  // Removendo adapter/family/target que exigem configurações específicas
  // O Prisma 8 detecta automaticamente baseado no schema e no ambiente
});