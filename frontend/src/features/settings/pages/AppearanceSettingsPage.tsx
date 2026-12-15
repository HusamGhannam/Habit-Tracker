import { PageContainer } from '@/components/common/PageContainer';
import { PageHeader } from '@/components/common/PageHeader';
import { PageSection } from '@/components/common/PageSection';
import { AppearanceSelector } from '@/features/settings/components/AppearanceSelector';

export function AppearanceSettingsPage() {
    return (
        <PageContainer size="narrow">
            <PageHeader
                title="Appearance"
                subtitle="Choose how Small Steps looks on this device."
                backTo="/settings"
                backLabel="Settings"
            />

            <PageSection>
                <AppearanceSelector />
            </PageSection>
        </PageContainer>
    );
}
