import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { AgreementDoc } from "@/components/AgreementDoc";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { Title } from "@/components/ui";
import { type Agreement, DEFAULT_AGREEMENT } from "@/lib/law";
import { getAgreement } from "@/lib/storage";

/** 체결된 단체협약서 보기 */
export default function AgreementScreen() {
  const [a, setA] = useState<Agreement>(DEFAULT_AGREEMENT);

  useFocusEffect(
    useCallback(() => {
      getAgreement().then(setA);
    }, []),
  );

  return (
    <Screen
      scroll
      footer={
        <>
          <PrimaryButton title="재교섭 요청" onPress={() => router.push("/bargain")} />
          <PrimaryButton title="닫기" variant="ghost" onPress={() => router.back()} />
        </>
      }
    >
      <Title>단체협약서</Title>
      <AgreementDoc a={a} signature={a.signature} />
    </Screen>
  );
}
