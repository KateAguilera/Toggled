import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ToggledWordmark } from '@/components/ToggledWordmark';
import { loadDraft } from '@/campaigns/drafts/storage';
import CreativeEditor from '@/pages/CreativeEditor';

export default function PublicCreativeDraft() {
  const { workspaceId, draftId } = useParams<{ workspaceId: string; draftId: string }>();
  const navigate = useNavigate();

  const draft = useMemo(() => (draftId ? loadDraft(draftId) : null), [draftId]);

  if (!draft || !workspaceId) {
    return (
      <AppLayout>
        <div className="p-8 max-w-3xl mx-auto">
          <Card>
            <CardContent className="py-10 text-center space-y-4">
              <ToggledWordmark size="md" className="mx-auto" />
              <div className="text-muted-foreground">Draft not found (it may have expired).</div>
              <Button onClick={() => navigate(`/workspaces/${workspaceId}/public-campaigns`)}>
                Back to Recipe Library
              </Button>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  return <CreativeEditor draft={draft} />;
}


