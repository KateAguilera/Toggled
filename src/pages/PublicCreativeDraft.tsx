import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { PageShell } from "@/components/PageShell";
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { loadDraft } from '@/campaigns/drafts/storage';
import CreativeEditor from '@/pages/CreativeEditor';

export default function PublicCreativeDraft() {
  const { workspaceId, draftId } = useParams<{ workspaceId: string; draftId: string }>();
  const navigate = useNavigate();

  const draft = useMemo(() => (draftId ? loadDraft(draftId) : null), [draftId]);

  if (!draft || !workspaceId) {
    return (
      <AppLayout>
        <PageShell variant="narrow">
          <Card>
            <CardContent className="py-10 text-center space-y-4">
              <div className="text-muted-foreground">Draft not found (it may have expired).</div>
              <Button onClick={() => navigate(`/workspaces/${workspaceId}/public-campaigns`)}>
                Back to Campaign Library
              </Button>
            </CardContent>
          </Card>
        </PageShell>
      </AppLayout>
    );
  }

  return <CreativeEditor draft={draft} />;
}


