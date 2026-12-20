// src/controller/rating.controller.ts
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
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
import { RatingService } from '../service/rating.service';
import { CreateRatingDto } from '../dto/create-rating.dto';
import { UpdateRatingDto } from '../dto/update-rating.dto';
import { AuthGuard } from '../guard/auth.guard';
import {
  UNAUTHORIZED_RESPONSE,
  failure,
  success,
} from '../swagger/swagger-examples';

const RATING_EXAMPLE = {
  ratingId: 1,
  movieId: 550,
  score: 5,
  comment: '최고의 영화',
  createdAt: '2026-09-13T21:00:00.000Z',
  updatedAt: '2026-09-13T21:00:00.000Z',
};

const NOT_MY_RATING_RESPONSE = {
  status: 403,
  description: '다른 회원이 작성한 평점',
  schema: failure(
    'RATING403_1',
    '본인이 작성한 평점만 수정하거나 삭제할 수 있습니다.',
  ),
};

const RATING_NOT_FOUND_RESPONSE = {
  status: 404,
  description: '존재하지 않는 평점',
  schema: failure('RATING404_1', '해당 평점을 찾을 수 없습니다.'),
};

const INVALID_SCORE_RESPONSE = {
  status: 400,
  description: '별점이 1~5 정수가 아니거나 후기가 500자 초과',
  schema: failure('COMMON400', '별점은 5점 이하여야 합니다.'),
};

// 공개 API(유저별 평점 조회)와 토큰 API가 섞여 있어서
// @ApiBearerAuth는 클래스가 아니라 토큰이 필요한 메서드에만 붙입니다.
@ApiTags('평점')
@Controller()
export class RatingController {
  constructor(private readonly ratingService: RatingService) {}

  @ApiOperation({
    summary: '유저별 평점 조회',
    description:
      '특정 회원이 남긴 평점 목록을 최근 순으로 조회합니다. 토큰 없이 호출할 수 있는 공개 API입니다.',
  })
  @ApiResponse({
    status: 200,
    description: '조회 성공 (평점 배열)',
    schema: { example: [RATING_EXAMPLE] },
  })
  @ApiResponse({
    status: 404,
    description: '존재하지 않는 회원',
    schema: failure('MEMBER404_1', '해당 회원을 찾을 수 없습니다.'),
  })
  @Get('members/:memberId/ratings')
  getMemberRatings(@Param('memberId', ParseIntPipe) memberId: number) {
    return this.ratingService.getRatingsByMember(memberId);
  }

  @ApiBearerAuth('bearerAuth')
  @ApiOperation({
    summary: '평점 등록',
    description:
      '토큰의 주인인 회원이 영화 하나에 평점을 남깁니다. 같은 영화에는 평점을 하나만 남길 수 있습니다.',
  })
  @ApiResponse({
    status: 201,
    description: '평점 등록 성공',
    schema: success('COMMON201', '평점을 등록했습니다.', RATING_EXAMPLE),
  })
  @ApiResponse(INVALID_SCORE_RESPONSE)
  @ApiResponse(UNAUTHORIZED_RESPONSE)
  @ApiResponse({
    status: 409,
    description: '이미 평점을 남긴 영화',
    schema: failure('RATING409_1', '이미 이 영화에 평점을 남기셨습니다.'),
  })
  @Post('ratings')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateRatingDto,
  ) {
    const result = await this.ratingService.create(request.memberId, dto);
    return {
      isSuccess: true,
      code: 'COMMON201',
      message: '평점을 등록했습니다.',
      result,
    };
  }

  @ApiBearerAuth('bearerAuth')
  @ApiOperation({
    summary: '평점 수정',
    description:
      '내가 남긴 평점의 별점과 후기를 수정합니다. 다른 회원의 평점은 수정할 수 없습니다.',
  })
  @ApiResponse({
    status: 200,
    description: '평점 수정 성공',
    schema: success('COMMON200', '평점을 수정했습니다.', RATING_EXAMPLE),
  })
  @ApiResponse(INVALID_SCORE_RESPONSE)
  @ApiResponse(UNAUTHORIZED_RESPONSE)
  @ApiResponse(NOT_MY_RATING_RESPONSE)
  @ApiResponse(RATING_NOT_FOUND_RESPONSE)
  @Patch('ratings/:ratingId')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async update(
    @Req() request: AuthenticatedRequest,
    @Param('ratingId', ParseIntPipe) ratingId: number,
    @Body() dto: UpdateRatingDto,
  ) {
    const result = await this.ratingService.update(
      request.memberId,
      ratingId,
      dto,
    );
    return {
      isSuccess: true,
      code: 'COMMON200',
      message: '평점을 수정했습니다.',
      result,
    };
  }

  @ApiBearerAuth('bearerAuth')
  @ApiOperation({
    summary: '평점 삭제',
    description:
      '내가 남긴 평점을 삭제합니다. 다른 회원의 평점은 삭제할 수 없습니다.',
  })
  @ApiResponse({
    status: 200,
    description: '평점 삭제 성공',
    schema: success('COMMON200', '평점을 삭제했습니다.', null),
  })
  @ApiResponse(UNAUTHORIZED_RESPONSE)
  @ApiResponse(NOT_MY_RATING_RESPONSE)
  @ApiResponse(RATING_NOT_FOUND_RESPONSE)
  @Delete('ratings/:ratingId')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async delete(
    @Req() request: AuthenticatedRequest,
    @Param('ratingId', ParseIntPipe) ratingId: number,
  ) {
    await this.ratingService.delete(request.memberId, ratingId);
    return {
      isSuccess: true,
      code: 'COMMON200',
      message: '평점을 삭제했습니다.',
      result: null,
    };
  }
}
