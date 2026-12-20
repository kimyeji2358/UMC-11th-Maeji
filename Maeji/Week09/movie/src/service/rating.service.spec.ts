// src/service/rating.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ApiException } from '../exception/api.exception';
import { Member } from '../entity/member.entity';
import { Rating } from '../entity/rating.entity';
import { RatingService } from './rating.service';

describe('RatingService', () => {
  let ratingService: RatingService;

  // RatingService가 사용하는 Repository 메서드만 가짜로 만듭니다.
  const ratingRepository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
    find: jest.fn(),
  };
  const memberRepository = {
    findOneBy: jest.fn(),
  };

  const member = { memberId: 1, nickname: '영화조아' } as Member;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RatingService,
        { provide: getRepositoryToken(Rating), useValue: ratingRepository },
        { provide: getRepositoryToken(Member), useValue: memberRepository },
      ],
    }).compile();

    ratingService = module.get<RatingService>(RatingService);
  });

  it('같은 영화에 평점을 중복 등록하면 RATING409_1 예외를 던지고 저장하지 않는다', async () => {
    // given: 회원은 존재하고, 이 영화에 이미 평점을 남긴 상황
    memberRepository.findOneBy.mockResolvedValue(member);
    ratingRepository.findOne.mockResolvedValue({
      ratingId: 1,
      movieId: 550,
      score: 5,
    });

    // when: 같은 영화에 평점을 다시 등록하면
    const error = (await ratingService
      .create(1, { movieId: 550, score: 4 })
      .catch((e: unknown) => e)) as ApiException;

    // then: 409 / RATING409_1 예외가 나고, 저장은 하지 않는다
    expect(error).toBeInstanceOf(ApiException);
    expect(error.code).toBe('RATING409_1');
    expect(error.getStatus()).toBe(409);
    expect(ratingRepository.save).not.toHaveBeenCalled();
  });

  it('남이 작성한 평점을 수정하려 하면 RATING403_1 예외를 던지고 저장하지 않는다', async () => {
    // given: 10번 평점의 작성자는 2번 회원인 상황
    ratingRepository.findOne.mockResolvedValue({
      ratingId: 10,
      movieId: 550,
      score: 5,
      member: { memberId: 2 },
    });

    // when: 1번 회원이 10번 평점을 수정하려 하면
    const error = (await ratingService
      .update(1, 10, { score: 1 })
      .catch((e: unknown) => e)) as ApiException;

    // then: 403 / RATING403_1 예외가 나고, 저장은 하지 않는다
    expect(error).toBeInstanceOf(ApiException);
    expect(error.code).toBe('RATING403_1');
    expect(error.getStatus()).toBe(403);
    expect(ratingRepository.save).not.toHaveBeenCalled();
  });
});
