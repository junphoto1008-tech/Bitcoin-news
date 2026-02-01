import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

export default function NotFound() {
  return (
    <div className="container flex min-h-[50vh] items-center justify-center py-8">
      <Card className="max-w-md">
        <CardContent className="space-y-4 p-6 text-center">
          <h1 className="text-4xl font-bold">404</h1>
          <p className="text-muted-foreground">
            페이지를 찾을 수 없습니다.
          </p>
          <Link href="/">
            <Button>홈으로 가기</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}
