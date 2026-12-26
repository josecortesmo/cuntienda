import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/auth.decorators';
import { QueryRefundsDto, RefundIndicatorsQueryDto } from './sales.dto';
import { RefundsService } from './application/refunds.service';

@ApiBearerAuth()
@ApiTags('Refunds')
@Controller('refunds')
@Roles('ADMIN')
export class RefundsController {
  constructor(private readonly refunds: RefundsService) {}

  @Get()
  list(@Query() query: QueryRefundsDto) {
    return this.refunds.list(query);
  }

  @Get('indicators')
  indicators(@Query() query: RefundIndicatorsQueryDto) {
    return this.refunds.indicators(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.refunds.findOne(id);
  }
}
