import { SignInForm } from "@/components";
import { Suspense } from "react";

const SignInPage = () => {
    return (
        <div className="flex flex-col items-center justify-center size-full">
            <div className="max-w-sm mx-auto size-full flex flex-col items-center mt-32 sm:mt-[140px]">
                <Suspense>
                    <SignInForm />
                </Suspense>
            </div>
        </div>
    )
};

export default SignInPage
