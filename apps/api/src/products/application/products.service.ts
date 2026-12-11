import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { AUDIT_PORT, AuditPort } from '../../audit/domain/audit.port';
import { CreateProductDto, QueryProductsDto, UpdateProductDto } from '../products.dto';
import { ProductEntity } from '../domain/product.entity';
import { PRODUCT_REPOSITORY, ProductRepository } from '../domain/product.repository';

@Injectable()
export class ProductsService {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(AUDIT_PORT) private readonly audit: AuditPort,
  ) {}

  async list(query: QueryProductsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const result = await this.products.list({
      page,
      limit,
      search: query.search,
      isActive: query.isActive,
      lowStock: query.lowStock,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
    });

    return {
      data: result.data.map((product) => this.present(product)),
      meta: { page, limit, total: result.total, totalPages: Math.ceil(result.total / limit) },
    };
  }

  async create(dto: CreateProductDto, actorId: string) {
    const exists = await this.products.findBySku(dto.sku);
    if (exists) throw new ConflictException('El SKU ya existe');

    const product = await this.products.create({
      sku: dto.sku,
      name: dto.name,
      cost: dto.cost,
      price: dto.price,
      stock: dto.stock,
      minStock: dto.minStock,
      createdById: actorId,
    });

    await this.audit.log(actorId, 'CREATE', 'PRODUCT', product.id);
    return this.present(product);
  }

  async findOne(id: string) {
    const product = await this.products.findById(id);
    if (!product) throw new NotFoundException('Producto no encontrado');
    return this.present(product);
  }

  async update(id: string, dto: UpdateProductDto, actorId: string) {
    const current = await this.products.findById(id);
    if (!current) throw new NotFoundException('Producto no encontrado');

    if (dto.sku && dto.sku !== current.sku) {
      const duplicate = await this.products.findBySku(dto.sku);
      if (duplicate) throw new ConflictException('El SKU ya existe');
    }

    const product = await this.products.update(id, {
      sku: dto.sku,
      name: dto.name,
      cost: dto.cost,
      price: dto.price,
      stock: dto.stock,
      minStock: dto.minStock,
      isActive: dto.isActive,
      updatedById: actorId,
    });

    await this.audit.log(actorId, 'UPDATE', 'PRODUCT', id, { ...dto });
    return this.present(product);
  }

  async deactivate(id: string, actorId: string) {
    const product = await this.products.findById(id);
    if (!product) throw new NotFoundException('Producto no encontrado');

    await this.products.update(id, { isActive: false, updatedById: actorId });
    await this.audit.log(actorId, 'DEACTIVATE', 'PRODUCT', id);
  }

  async lowStock(query: QueryProductsDto) {
    return this.list({ ...query, lowStock: true });
  }

  private present(product: ProductEntity) {
    return {
      id: product.id,
      sku: product.sku,
      name: product.name,
      cost: product.cost.format(),
      price: product.price.format(),
      stock: product.stock,
      minStock: product.minStock,
      isActive: product.isActive,
      createdById: product.createdById,
      updatedById: product.updatedById,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
      lowStock: product.lowStock,
    };
  }
}
