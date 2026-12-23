// packages/prisma/seed.js - Seed inicial para Vértice Desk
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

// Carrega o .env da RAIZ do projeto (funciona rodando de qualquer pasta)
dotenv.config({ path: join(dirname(fileURLToPath(import.meta.url)), '../../.env') });

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seed inicial para Vértice Desk...');
  
  // 1. Criar tenants (empresas)
  const cartorio = await prisma.tenant.upsert({
    where: { key: 'cartorio' },
    update: {},
    create: {
      key: 'cartorio',
      name: 'Cartório 1º Ofício',
      plan: 'pro',
      status: 'active',
      featureFlags: {
        aiText: true,
        aiAudio: true,
        protocol: true,
        manualTag: true,
        pix: true,
        catalog: false,
        sla: true
      }
    }
  });
  
  const loja = await prisma.tenant.upsert({
    where: { key: 'loja' },
    update: {},
    create: {
      key: 'loja',
      name: 'Vértice Store (Loja)',
      plan: 'pro',
      status: 'active',
      featureFlags: {
        aiText: true,
        aiAudio: true,
        protocol: true,
        manualTag: true,
        pix: true,
        catalog: true,
        sla: false
      }
    }
  });
  
  const provedor = await prisma.tenant.upsert({
    where: { key: 'provedor' },
    update: {},
    create: {
      key: 'provedor',
      name: 'NetFlash Provedor',
      plan: 'pro',
      status: 'active',
      featureFlags: {
        aiText: true,
        aiAudio: true,
        protocol: true,
        manualTag: true,
        pix: true,
        catalog: false,
        sla: true
      }
    }
  });
  
  console.log('✅ Tenants criados:', cartorio.name, loja.name, provedor.name);
  
  // 2. Criar filas para cada tenant
  const cartorioQueues = [
    { name: 'Registro Civil', color: '#10b981', sortOrder: 1 },
    { name: 'Reconhecimento de Firma', color: '#f59e0b', sortOrder: 2 },
    { name: 'Atos Notariais PJ', color: '#3b82f6', sortOrder: 3 },
    { name: 'Certidões', color: '#8b5cf6', sortOrder: 4 }
  ];
  
  const lojaQueues = [
    { name: 'Vendas', color: '#10b981', sortOrder: 1 },
    { name: 'Trocas & Garantias', color: '#f59e0b', sortOrder: 2 },
    { name: 'Status de Pedido', color: '#3b82f6', sortOrder: 3 },
    { name: 'Financeiro', color: '#8b5cf6', sortOrder: 4 }
  ];
  
  const provedorQueues = [
    { name: 'Suporte Técnico', color: '#10b981', sortOrder: 1 },
    { name: 'Financeiro', color: '#f59e0b', sortOrder: 2 },
    { name: 'Comercial', color: '#3b82f6', sortOrder: 3 },
    { name: 'Cancelamento', color: '#8b5cf6', sortOrder: 4 }
  ];
  
  for (const queue of cartorioQueues) {
    const existing = await prisma.tenantQueue.findFirst({
      where: { tenantId: cartorio.id, name: queue.name }
    });
    if (!existing) {
      await prisma.tenantQueue.create({
        data: { ...queue, tenantId: cartorio.id }
      });
    }
  }
  
  for (const queue of lojaQueues) {
    const existing = await prisma.tenantQueue.findFirst({
      where: { tenantId: loja.id, name: queue.name }
    });
    if (!existing) {
      await prisma.tenantQueue.create({
        data: { ...queue, tenantId: loja.id }
      });
    }
  }
  
  for (const queue of provedorQueues) {
    const existing = await prisma.tenantQueue.findFirst({
      where: { tenantId: provedor.id, name: queue.name }
    });
    if (!existing) {
      await prisma.tenantQueue.create({
        data: { ...queue, tenantId: provedor.id }
      });
    }
  }
  
  console.log('✅ Filas criadas para todos os tenants');
  
  // 3. Criar tags para cada tenant
  const cartorioTags = [
    { name: 'Reconhecimento de Firma', color: '#10b981' },
    { name: 'Ata Notarial PJ', color: '#f59e0b' },
    { name: 'Certidão de Nascimento', color: '#3b82f6' },
    { name: 'Escritura Pública', color: '#8b5cf6' },
    { name: 'Dúvida Geral', color: '#6b7280' }
  ];
  
  const lojaTags = [
    { name: 'Dúvida de Produto', color: '#10b981' },
    { name: 'Troca / Devolução', color: '#f59e0b' },
    { name: 'Rastreio de Pedido', color: '#3b82f6' },
    { name: 'Pagamento Pix', color: '#8b5cf6' },
    { name: 'Dúvida Geral', color: '#6b7280' }
  ];
  
  const provedorTags = [
    { name: 'Sem Conexão', color: '#10b981' },
    { name: 'Lentidão', color: '#f59e0b' },
    { name: '2ª Via Boleto', color: '#3b82f6' },
    { name: 'Upgrade Plano', color: '#8b5cf6' },
    { name: 'Dúvida Geral', color: '#6b7280' }
  ];
  
  for (const tag of cartorioTags) {
    const existing = await prisma.tenantTag.findFirst({
      where: { tenantId: cartorio.id, name: tag.name }
    });
    if (!existing) {
      await prisma.tenantTag.create({
        data: { ...tag, tenantId: cartorio.id }
      });
    }
  }
  
  for (const tag of lojaTags) {
    const existing = await prisma.tenantTag.findFirst({
      where: { tenantId: loja.id, name: tag.name }
    });
    if (!existing) {
      await prisma.tenantTag.create({
        data: { ...tag, tenantId: loja.id }
      });
    }
  }
  
  for (const tag of provedorTags) {
    const existing = await prisma.tenantTag.findFirst({
      where: { tenantId: provedor.id, name: tag.name }
    });
    if (!existing) {
      await prisma.tenantTag.create({
        data: { ...tag, tenantId: provedor.id }
      });
    }
  }
  
  console.log('✅ Tags criadas para todos os tenants');
  
  // 4. Criar usuários (senhas com hash bcrypt)
  const hashedPassword = await bcrypt.hash('senha123', 10);
  
  const users = [
    // Super Admin
    { email: 'admin@vertedesk.com', password: hashedPassword, name: 'Super Admin', role: 'super_admin', tenantId: null },
    
    // Cartório
    { email: 'gestor@cartorio.com', password: hashedPassword, name: 'Gestor Cartório', role: 'gestor', tenantId: cartorio.id },
    { email: 'supervisor@cartorio.com', password: hashedPassword, name: 'Supervisor Cartório', role: 'supervisor', tenantId: cartorio.id },
    { email: 'atendente1@cartorio.com', password: hashedPassword, name: 'Atendente 1', role: 'atendente', tenantId: cartorio.id },
    { email: 'atendente2@cartorio.com', password: hashedPassword, name: 'Atendente 2', role: 'atendente', tenantId: cartorio.id },
    
    // Loja
    { email: 'gestor@loja.com', password: hashedPassword, name: 'Gestor Loja', role: 'gestor', tenantId: loja.id },
    { email: 'supervisor@loja.com', password: hashedPassword, name: 'Supervisor Loja', role: 'supervisor', tenantId: loja.id },
    { email: 'atendente1@loja.com', password: hashedPassword, name: 'Atendente 1', role: 'atendente', tenantId: loja.id },
    
    // Provedor
    { email: 'gestor@provedor.com', password: hashedPassword, name: 'Gestor Provedor', role: 'gestor', tenantId: provedor.id },
    { email: 'supervisor@provedor.com', password: hashedPassword, name: 'Supervisor Provedor', role: 'supervisor', tenantId: provedor.id },
    { email: 'atendente1@provedor.com', password: hashedPassword, name: 'Atendente 1', role: 'atendente', tenantId: provedor.id },
    { email: 'atendente2@provedor.com', password: hashedPassword, name: 'Atendente 2', role: 'atendente', tenantId: provedor.id }
  ];
  
  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {},
      create: user
    });
  }
  
  console.log('✅ Usuários criados com senhas criptografadas');
  
  // 5. Criar feature flags para cada tenant
  const allFlags = ['aiText', 'aiAudio', 'protocol', 'manualTag', 'pix', 'catalog', 'sla'];
  
  for (const tenant of [cartorio, loja, provedor]) {
    const flags = tenant.featureFlags || {};
    for (const flagKey of allFlags) {
      await prisma.tenantFeatureFlag.upsert({
        where: { tenantId_key: { tenantId: tenant.id, key: flagKey } },
        update: { value: flags[flagKey] || false },
        create: { tenantId: tenant.id, key: flagKey, value: flags[flagKey] || false }
      });
    }
  }
  
  console.log('✅ Feature flags criadas para todos os tenants');
  
  // 6. Criar instâncias WhatsApp (simuladas)
  const instances = [
    { name: 'WhatsApp Cartório', tenantId: cartorio.id, integration: 'BAILEYS', status: 'DISCONNECTED' },
    { name: 'WhatsApp Loja', tenantId: loja.id, integration: 'BAILEYS', status: 'DISCONNECTED' },
    { name: 'WhatsApp Provedor', tenantId: provedor.id, integration: 'BAILEYS', status: 'DISCONNECTED' }
  ];
  
  for (const instance of instances) {
    const existing = await prisma.whatsAppInstance.findFirst({
      where: { tenantId: instance.tenantId, name: instance.name }
    });
    if (!existing) {
      await prisma.whatsAppInstance.create({
        data: instance
      });
    }
  }
  
  console.log('✅ Instâncias WhatsApp criadas');
  
  console.log('🎉 Seed concluído com sucesso!');
  console.log('\n📋 Credenciais de acesso:');
  console.log('   Super Admin: admin@vertedesk.com / senha123');
  console.log('   Gestor Cartório: gestor@cartorio.com / senha123');
  console.log('   Gestor Loja: gestor@loja.com / senha123');
  console.log('   Gestor Provedor: gestor@provedor.com / senha123');
  console.log('\n🔐 Senhas de todos os usuários: senha123');
}

main()
  .catch((e) => {
    console.error('❌ Erro no seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });