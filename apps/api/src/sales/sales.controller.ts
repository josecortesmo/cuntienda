import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { AuthUser, CurrentUser, Roles } from '../common/auth.decorators';
import { CreateSaleDto, IndicatorsQueryDto, QuerySalesDto } from './sales.dto';
import { SalesService } from './application/sales.service';

@ApiBearerAuth()
@ApiTags('Sales')
@Controller('sales')
export class SalesController {
  constructor(private readonly sales: SalesService) {}

  @Post()
  create(@Body() dto: CreateSaleDto, @CurrentUser() user: AuthUser) {
    return this.sales.create(dto, user.id);
  }

  @Get()
  @Roles(Role.ADMIN)
  list(@Query() query: QuerySalesDto) {
    return this.sales.list(query);
  }

  @Get('indicators')
  @Roles(Role.ADMIN)
  indicators(@Query() query: IndicatorsQueryDto) {
    return this.sales.indicators(query);
  }

  @Get(':id')
  @Roles(Role.ADMIN)
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.sales.findOne(id);
  }
}
