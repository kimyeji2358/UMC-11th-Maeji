// src/controller/favorite.controller.ts
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../guard/auth.guard';
import { CreateFavoriteDto } from '../dto/create-favorite.dto';
import { AuthGuard } from '../guard/auth.guard';
import { FavoriteService } from '../service/favorite.service';
import {
  UNAUTHORIZED_RESPONSE,
  failure,
  success,
} from '../swagger/swagger-examples';

const FAVORITE_EXAMPLE = {
  favoriteId: 1,
  movieId: 550,
  createdAt: '2026-09-13T21:00:00.000Z',
};

// 즐겨찾기는 모두 로그인한 회원의 데이터라 컨트롤러 전체에 AuthGuard를 붙입니다.
// 문서에도 클래스 단위로 자물쇠(@ApiBearerAuth)를 붙여 모든 API에 표시합니다.
@ApiTags('즐겨찾기')
@ApiBearerAuth('bearerAuth')
@Controller('favorites')
@UseGuards(AuthGuard)
export class FavoriteController {
  constructor(private readonly favoriteService: FavoriteService) {}

  @ApiOperation({
    summary: '즐겨찾기 등록',
    description:
      '토큰의 주인인 회원이 TMDB 영화 ID 하나를 즐겨찾기에 추가합니다.',
  })
  // NestJS는 컨트롤러가 돌려주는 객체의 모양을 실행 중에만 알 수 있어서, 응답 예시를 직접 적어줍니다.
  @ApiResponse({
    status: 201,
    description: '즐겨찾기 등록 성공',
    schema: success('COMMON201', '즐겨찾기를 등록했습니다.', FAVORITE_EXAMPLE),
  })
  @ApiResponse({
    status: 400,
    description: '영화 ID가 없거나 양의 정수가 아님',
    schema: failure('COMMON400', '영화 ID는 양수여야 합니다.'),
  })
  @ApiResponse(UNAUTHORIZED_RESPONSE)
  @ApiResponse({
    status: 409,
    description: '이미 즐겨찾기한 영화',
    schema: failure('FAVORITE409_1', '이미 이 영화를 즐겨찾기하셨습니다.'),
  })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateFavoriteDto,
  ) {
    const result = await this.favoriteService.create(request.memberId, dto);

    return {
      isSuccess: true,
      code: 'COMMON201',
      message: '즐겨찾기를 등록했습니다.',
      result,
    };
  }

  @ApiOperation({
    summary: '내 즐겨찾기 조회',
    description:
      '토큰의 주인인 회원의 즐겨찾기 목록을 최근에 등록한 순서로 조회합니다. 없으면 빈 배열입니다.',
  })
  @ApiResponse({
    status: 200,
    description: '조회 성공',
    schema: success('COMMON200', '내 즐겨찾기 목록을 조회했습니다.', [
      FAVORITE_EXAMPLE,
    ]),
  })
  @ApiResponse(UNAUTHORIZED_RESPONSE)
  @Get()
  @HttpCode(HttpStatus.OK)
  async getMyFavorites(@Req() request: AuthenticatedRequest) {
    const result = await this.favoriteService.getMyFavorites(request.memberId);

    return {
      isSuccess: true,
      code: 'COMMON200',
      message: '내 즐겨찾기 목록을 조회했습니다.',
      result,
    };
  }

  @ApiOperation({
    summary: '즐겨찾기 여부 조회',
    description:
      '이 영화를 즐겨찾기했는지 확인합니다. 즐겨찾기하지 않았어도 오류(404)가 아니라 isFavorite: false로 응답합니다.',
  })
  @ApiResponse({
    status: 200,
    description: '조회 성공',
    schema: success('COMMON200', '즐겨찾기 여부를 조회했습니다.', {
      isFavorite: false,
    }),
  })
  @ApiResponse(UNAUTHORIZED_RESPONSE)
  @Get(':movieId')
  @HttpCode(HttpStatus.OK)
  async getStatus(
    @Req() request: AuthenticatedRequest,
    @Param('movieId', ParseIntPipe) movieId: number,
  ) {
    const result = await this.favoriteService.getStatus(
      request.memberId,
      movieId,
    );

    return {
      isSuccess: true,
      code: 'COMMON200',
      message: '즐겨찾기 여부를 조회했습니다.',
      result,
    };
  }

  @ApiOperation({
    summary: '즐겨찾기 해제',
    description: '즐겨찾기한 영화를 내 목록에서 뺍니다.',
  })
  @ApiResponse({
    status: 200,
    description: '해제 성공',
    schema: success('COMMON200', '즐겨찾기를 해제했습니다.', null),
  })
  @ApiResponse(UNAUTHORIZED_RESPONSE)
  @ApiResponse({
    status: 404,
    description: '즐겨찾기하지 않은 영화',
    schema: failure('FAVORITE404_1', '즐겨찾기한 영화를 찾을 수 없습니다.'),
  })
  @Delete(':movieId')
  @HttpCode(HttpStatus.OK)
  async delete(
    @Req() request: AuthenticatedRequest,
    @Param('movieId', ParseIntPipe) movieId: number,
  ) {
    await this.favoriteService.delete(request.memberId, movieId);

    return {
      isSuccess: true,
      code: 'COMMON200',
      message: '즐겨찾기를 해제했습니다.',
      result: null,
    };
  }
}
