import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditAction, AuditEntity, Prisma } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto, QueryProductsDto, UpdateProductDto } from './products.dto';

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(query: QueryProductsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    let idFilter: Prisma.ProductWhereInput = {};
    if (query.lowStock === true) {
      const rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM products WHERE is_active = true AND stock <= min_stock
      `;
      idFilter = { id: { in: rows.map((row) => row.id) } };
    }

    const where: Prisma.ProductWhereInput = {
      ...idFilter,
      ...(query.isActive === undefined ? {} : { isActive: query.isActive }),
      ...(query.search
        ? {
            OR: [
              { sku: { contains: query.search, mode: 'insensitive' } },
              { name: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.ProductOrderByWithRelationInput = {
      [query.sortBy ?? 'createdAt']: query.sortOrder ?? 'desc',
    };

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.product.count({ where }),
      this.prisma.product.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy,
      }),
    ]);

    return {
      data: rows.map((row) => this.present(row)),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async create(dto: CreateProductDto, actorId: string) {
    const exists = await this.prisma.product.findUnique({ where: { sku: dto.sku } });
    if (exists) throw new ConflictException('El SKU ya existe');

    const product = await this.prisma.product.create({
      data: { ...dto, createdById: actorId },
    });

    await this.audit.log(actorId, AuditAction.CREATE, AuditEntity.PRODUCT, product.id);
    return this.present(product);
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Producto no encontrado');
    return this.present(product);
  }

  async update(id: string, dto: UpdateProductDto, actorId: string) {
    const current = await this.prisma.product.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Producto no encontrado');

    if (dto.sku && dto.sku !== current.sku) {
      const duplicate = await this.prisma.product.findUnique({ where: { sku: dto.sku } });
      if (duplicate) throw new ConflictException('El SKU ya existe');
    }

    const product = await this.prisma.product.update({
      where: { id },
      data: { ...dto, updatedById: actorId },
    });

    await this.audit.log(actorId, AuditAction.UPDATE, AuditEntity.PRODUCT, id, { ...dto });
    return this.present(product);
  }

  async deactivate(id: string, actorId: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Producto no encontrado');

    await this.prisma.product.update({
      where: { id },
      data: { isActive: false, updatedById: actorId },
    });
    await this.audit.log(actorId, AuditAction.DEACTIVATE, AuditEntity.PRODUCT, id);
  }

  async lowStock(query: QueryProductsDto) {
    return this.list({ ...query, lowStock: true });
  }

  private present(product: {
    id: string;
    sku: string;
    name: string;
    cost: Prisma.Decimal;
    price: Prisma.Decimal;
    stock: number;
    minStock: number;
    isActive: boolean;
    createdById: string;
    updatedById: string | null;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      ...product,
      cost: product.cost.toFixed(2),
      price: product.price.toFixed(2),
      lowStock: product.stock <= product.minStock,
    };
  }
}
