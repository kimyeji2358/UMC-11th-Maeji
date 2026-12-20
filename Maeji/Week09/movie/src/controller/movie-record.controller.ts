// src/controller/movie-record.controller.ts
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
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
import { CreateMovieRecordDto } from '../dto/create-movie-record.dto';
import { AuthGuard } from '../guard/auth.guard';
import { MovieRecordService } from '../service/movie-record.service';
import {
  UNAUTHORIZED_RESPONSE,
  failure,
  success,
} from '../swagger/swagger-examples';

@ApiTags('영화 기록')
@ApiBearerAuth('bearerAuth')
@Controller('movie-records')
@UseGuards(AuthGuard)
export class MovieRecordController {
  constructor(private readonly movieRecordService: MovieRecordService) {}

  @ApiOperation({
    summary: '영화 기록 저장 (평점 + 즐겨찾기)',
    description:
      '평점과 즐겨찾기를 하나의 트랜잭션으로 함께 저장합니다. 하나라도 실패하면 둘 다 저장되지 않습니다.',
  })
  @ApiResponse({
    status: 201,
    description: '영화 기록 저장 성공',
    schema: success('COMMON201', '영화 기록을 저장했습니다.', {
      rating: {
        ratingId: 1,
        movieId: 550,
        score: 5,
        comment: '최고의 영화',
        createdAt: '2026-09-13T21:00:00.000Z',
        updatedAt: '2026-09-13T21:00:00.000Z',
      },
      favorite: {
        favoriteId: 1,
        movieId: 550,
        createdAt: '2026-09-13T21:00:00.000Z',
      },
    }),
  })
  @ApiResponse(UNAUTHORIZED_RESPONSE)
  @ApiResponse({
    status: 409,
    description:
      '이미 평점을 남긴 영화(RATING409_1) 또는 이미 즐겨찾기한 영화(FAVORITE409_1)',
    schema: failure('RATING409_1', '이미 이 영화에 평점을 남기셨습니다.'),
  })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateMovieRecordDto,
  ) {
    const result = await this.movieRecordService.create(request.memberId, dto);

    return {
      isSuccess: true,
      code: 'COMMON201',
      message: '영화 기록을 저장했습니다.',
      result,
    };
  }
}
