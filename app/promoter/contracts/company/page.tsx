"use client"

import { useEffect, useState } from "react"
import {
  EDITORIAL_CARD,
  EditorialBackLink,
  EditorialPageTitle,
  PromoterPage,
  SkeletonBlock,
} from "@/components/ui/editorial"
import { BrandForm } from "@/components/promoter/contract/brand-form"
import { CompanyForm } from "@/components/promoter/contract/company-form"
import { EMPTY_PARTY } from "@/components/promoter/contract/form"
import { getCompanyProfile } from "@/lib/api/contract"
import type { ContractParty } from "@/lib/api/types/contract"
import { loadFailed } from "@/lib/toast"

export default function CompanyDataPage() {
  const [profile, setProfile] = useState<ContractParty | null>(null)

  useEffect(() => {
    getCompanyProfile()
      .then((p) => setProfile(p ?? { ...EMPTY_PARTY }))
      .catch(loadFailed("los datos de tu empresa"))
  }, [])

  return (
    <PromoterPage>
      <EditorialBackLink href="/promoter/contracts/library" label="BIBLIOTECA" />
      <EditorialPageTitle
        eyebrow="Contratos"
        title="Mi empresa y marca"
        description="Tus datos como Parte A y el aspecto de tus documentos. Cambiarlos no modifica los contratos que ya existen."
      />
      {profile ? (
        <div className="space-y-5">
          <section className={`space-y-4 p-5 ${EDITORIAL_CARD}`}>
            <p className="text-base font-black text-black">Datos fiscales</p>
            <CompanyForm initial={profile} onSaved={setProfile} />
          </section>
          <section className={`space-y-4 p-5 ${EDITORIAL_CARD}`}>
            <p className="text-base font-black text-black">Marca</p>
            <BrandForm />
          </section>
        </div>
      ) : (
        <SkeletonBlock className="h-64" />
      )}
    </PromoterPage>
  )
}
