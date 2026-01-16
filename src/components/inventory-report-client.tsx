'use client';
import { useFormState, useFormStatus } from 'react-dom';
import { generateReportAction } from '@/app/report/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertCircle, Sparkles } from 'lucide-react';
import type { Vehicle } from '@/types';

type InventoryReportClientProps = {
  vehicles: Vehicle[];
};

const initialState = {
  message: null,
  report: null,
  error: null,
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} size="lg" className="w-full sm:w-auto">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Generating Report...
        </>
      ) : (
        <>
            <Sparkles className="mr-2 h-4 w-4" />
            Generate AI Report
        </>
      )}
    </Button>
  );
}

export default function InventoryReportClient({
  vehicles,
}: InventoryReportClientProps) {
  const [state, formAction] = useFormState(generateReportAction, initialState);

  return (
    <Card className="max-w-4xl mx-auto">
      <form action={formAction}>
        <input
          type="hidden"
          name="vehicles"
          value={JSON.stringify(vehicles)}
        />
        <CardHeader>
            <p className="text-muted-foreground">
                Analyze your current inventory of <span className="font-bold text-foreground">{vehicles.length} vehicles</span> to discover what sells fastest. The AI will examine patterns in make, model, location, and features to provide actionable insights for optimizing your sales strategy.
            </p>
        </CardHeader>
        <CardFooter className="flex-col sm:flex-row justify-center border-t pt-6">
            <SubmitButton />
        </CardFooter>
      </form>

      {state.error && (
        <div className="p-6 pt-0">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>
                {typeof state.error === 'string' ? state.error : 'An unexpected error occurred.'}
            </AlertDescription>
          </Alert>
        </div>
      )}

      {state.report && (
        <CardContent>
            <div className="prose prose-sm sm:prose-base max-w-none dark:prose-invert bg-muted/30 p-6 rounded-lg border">
                <h3 className="font-headline text-xl font-bold flex items-center"><Sparkles className="mr-2 h-5 w-5 text-primary" />AI Analysis</h3>
                <div
                    dangerouslySetInnerHTML={{
                        __html: state.report
                        .replace(/(\- .*\n)/g, '<p>$1</p>') // wrap list items in paragraphs
                        .replace(/\n/g, '<br />') // convert newlines to breaks
                    }}
                />
            </div>
        </CardContent>
      )}
    </Card>
  );
}
