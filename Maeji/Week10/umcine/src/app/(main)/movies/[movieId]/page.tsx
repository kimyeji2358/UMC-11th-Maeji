import { Suspense } from "react";
import { MovieDetailPage } from "../../../../screens/movies/movie-detail-page";

interface MovieDetailRoutePageProps {
  params: Promise<{ movieId: string }>;
}

export default function MovieDetailRoutePage({
  params,
}: MovieDetailRoutePageProps) {
  return (
    <Suspense
      fallback={<p className="py-20 text-center">영화 정보를 불러오는 중이에요.</p>}
    >
      <MovieDetailScreen params={params} />
    </Suspense>
  );
}

async function MovieDetailScreen({ params }: MovieDetailRoutePageProps) {
  const { movieId } = await params;

  return <MovieDetailPage movieIdParam={movieId} />;
}
