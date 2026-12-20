// src/controller/member.controller.ts
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  UseGuards,
  Patch,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CreateMemberDto } from '../dto/create-member.dto';
import { AuthGuard } from '../guard/auth.guard';
import type { AuthenticatedRequest } from '../guard/auth.guard';
import { MemberService } from '../service/member.service';
import { MemberUpdateRequestDto } from '../dto/member-update-request.dto';
import {
  UNAUTHORIZED_RESPONSE,
  failure,
  success,
} from '../swagger/swagger-examples';

const MEMBER_INFO_EXAMPLE = {
  email: 'challenger@umc.com',
  nickname: '영화조아',
  createdAt: '2026-09-13T21:00:00.000Z',
};

// 공개 API와 토큰 API가 섞여 있어서 @ApiBearerAuth는 토큰이 필요한 메서드에만 붙입니다.
@ApiTags('회원')
@Controller('members')
export class MemberController {
  constructor(private readonly memberService: MemberService) {}

  @ApiOperation({
    summary: '닉네임 중복 체크',
    description:
      '이 닉네임을 쓸 수 있는지 확인합니다. 토큰 없이 호출할 수 있는 공개 API입니다.',
  })
  @ApiResponse({
    status: 200,
    description: 'available이 true면 사용 가능',
    schema: { example: { available: true } },
  })
  @Get('nickname/:nickname')
  checkNickname(@Param('nickname') nickname: string) {
    return this.memberService.checkNickname(nickname);
  }

  @ApiOperation({
    summary: '이메일 중복 체크',
    description:
      '이 이메일로 가입할 수 있는지 확인합니다. 토큰 없이 호출할 수 있는 공개 API입니다.',
  })
  @ApiResponse({
    status: 200,
    description: 'available이 true면 사용 가능',
    schema: { example: { available: true } },
  })
  @Get('email/:email')
  checkEmail(@Param('email') email: string) {
    return this.memberService.checkEmail(email);
  }

  @ApiOperation({
    summary: '회원가입',
    description:
      '이메일, 비밀번호, 닉네임으로 회원을 등록합니다. 토큰이 없어도 호출할 수 있는 공개 API입니다.',
  })
  @ApiResponse({
    status: 201,
    description: '회원가입 성공',
    schema: success('COMMON201', '회원가입에 성공했습니다.', {
      memberId: 1,
      email: 'challenger@umc.com',
      nickname: '영화조아',
    }),
  })
  @ApiResponse({
    status: 400,
    description: '입력 규칙 위반 (이메일 형식, 비밀번호 규칙, 닉네임 길이)',
    schema: failure(
      'COMMON400',
      '비밀번호는 대문자/소문자/숫자/특수문자를 포함한 8자 이상이어야 합니다.',
    ),
  })
  @ApiResponse({
    status: 409,
    description: '이미 사용 중인 이메일 또는 닉네임',
    schema: failure('COMMON409', '이미 사용 중인 이메일입니다.'),
  })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async signUp(@Body() dto: CreateMemberDto) {
    const result = await this.memberService.signUp(dto);

    return {
      isSuccess: true,
      code: 'COMMON201',
      message: '회원가입에 성공했습니다.',
      result,
    };
  }

  @ApiBearerAuth('bearerAuth')
  @ApiOperation({
    summary: '내 정보 조회',
    description: '토큰의 주인인 회원의 이메일, 닉네임, 가입일을 조회합니다.',
  })
  @ApiResponse({
    status: 200,
    description: '조회 성공',
    schema: success(
      'COMMON200',
      '회원 정보를 조회했습니다.',
      MEMBER_INFO_EXAMPLE,
    ),
  })
  @ApiResponse(UNAUTHORIZED_RESPONSE)
  @ApiResponse({
    status: 404,
    description: '탈퇴 등으로 회원이 존재하지 않음',
    schema: failure('MEMBER404_1', '해당 회원을 찾을 수 없습니다.'),
  })
  @Get('me')
  @UseGuards(AuthGuard)
  async getMyInfo(@Req() request: AuthenticatedRequest) {
    const result = await this.memberService.getMyInfo(request.memberId);

    return {
      isSuccess: true,
      code: 'COMMON200',
      message: '회원 정보를 조회했습니다.',
      result,
    };
  }

  @ApiBearerAuth('bearerAuth')
  @ApiOperation({
    summary: '내 정보 수정',
    description: '토큰의 주인인 회원의 닉네임을 수정합니다.',
  })
  @ApiResponse({
    status: 200,
    description: '수정 성공',
    schema: success(
      'COMMON200',
      '회원 정보를 수정했습니다.',
      MEMBER_INFO_EXAMPLE,
    ),
  })
  @ApiResponse({
    status: 400,
    description: '닉네임 길이 규칙 위반',
    schema: failure('COMMON400', '닉네임은 2자 이상 12자 이하여야 합니다.'),
  })
  @ApiResponse(UNAUTHORIZED_RESPONSE)
  @ApiResponse({
    status: 409,
    description: '다른 회원이 이미 쓰고 있는 닉네임',
    schema: failure('MEMBER409_1', '이미 사용 중인 닉네임입니다.'),
  })
  @Patch('me')
  @UseGuards(AuthGuard)
  async updateMyInfo(
    @Req() request: AuthenticatedRequest,
    @Body() dto: MemberUpdateRequestDto,
  ) {
    const result = await this.memberService.updateMyInfo(
      request.memberId,
      dto,
    );
    return {
      isSuccess: true,
      code: 'COMMON200',
      message: '회원 정보를 수정했습니다.',
      result,
    };
  }
}
