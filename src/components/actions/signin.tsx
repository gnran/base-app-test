"use client";

import { useState, useCallback } from "react";

import { sdk } from "@farcaster/miniapp-sdk";
import { SignInResult } from "@farcaster/miniapp-core/dist/actions/SignIn";
import { createAppClient, generateNonce, viemConnector } from "@farcaster/auth-client";
import { Button } from "~/components/ui/button";
import { useFrameContext } from "~/components/providers/frame-provider";

export function SignInAction() {
  const frameContext = useFrameContext();
  const [signingIn, setSigningIn] = useState<boolean>(false);
  const [signInResult, setSignInResult] = useState<SignInResult | undefined>(undefined);
  const [signInFailure, setSignInFailure] = useState<string | undefined>(undefined);
  const [verifyResponse, setVerifyResponse] = useState<unknown>(undefined);
  const [verifyParams, setVerifyParams] = useState<unknown>(undefined);


  const getNonce = useCallback(async (): Promise<string> => {
    // const nonce = await getCsrfToken();
    const nonce = await generateNonce();
    if (!nonce) throw new Error("Unable to generate nonce");
    return nonce;
  }, []);

  const handleSignIn = useCallback(async (): Promise<void> => {
    try {
      setSigningIn(true);
      // Reset all existing state
      setSignInResult(undefined);
      setSignInFailure(undefined);
      setVerifyResponse(undefined);
      setVerifyParams(undefined);
      
      // Check if we're in a mini app environment
      if (!frameContext?.isInMiniApp) {
        throw new Error("This action requires a mini app environment. Please open this app in Base App or Farcaster.");
      }
      
      // Ensure SDK is initialized - wait for context first
      try {
        await sdk.context;
        // Call ready() to ensure SDK is fully initialized
        if (sdk.actions && typeof sdk.actions.ready === 'function') {
          sdk.actions.ready();
          // Give SDK a moment to initialize
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      } catch (err) {
        throw new Error("SDK context not available. Please ensure you're running in a mini app environment.");
      }
      
      // Ensure actions are available
      if (!sdk.actions) {
        throw new Error("SDK actions not available. Please ensure you're running in a mini app environment.");
      }
      
      // Ensure signIn method exists
      if (!sdk.actions.signIn || typeof sdk.actions.signIn !== 'function') {
        throw new Error("SDK signIn action not available. Please ensure you're running in a mini app environment with the required capabilities.");
      }
      
      const nonce = await getNonce();
      const result = await sdk.actions.signIn({ nonce });
      setSignInResult(result);

      // Verify the sign-in message
      const appClient = createAppClient({
        ethereum: viemConnector(),
      });

      const verifyRequestParams = {
        message: result.message,
        signature: result.signature as `0x${string}`,
        domain: new URL(window.location.origin).hostname,
        nonce: nonce,
        acceptAuthAddress: true
      };
      
      // Store params for debugging
      setVerifyParams(verifyRequestParams);

      const verifyResult = await appClient.verifySignInMessage(verifyRequestParams);
      setVerifyResponse(verifyResult);


    } catch (error) {
      console.error("Sign in error:", error);
      setSignInFailure(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setSigningIn(false);
    }
  }, [getNonce, frameContext]);



  return (
    <div className="mb-4">
      <div className="p-3 bg-muted border border-border rounded-lg my-2">
        <pre className="font-mono text-xs text-primary font-medium">sdk.actions.signIn</pre>
      </div>
      <Button onClick={handleSignIn} disabled={signingIn}>
        {signingIn ? "Signing In..." : "Sign In with Farcaster"}
      </Button>
      {signInFailure && !signingIn && (
        <div className="my-2 p-3 text-xs overflow-x-scroll bg-muted border border-border rounded-lg font-mono">
          <div className="font-semibold text-muted-foreground mb-1">SIWF Error</div>
          <div className="whitespace-pre text-destructive">{signInFailure}</div>
        </div>
      )}
      {verifyParams !== undefined && !signingIn && (
        <div className="my-2">

          <div className="p-3 text-xs overflow-x-scroll bg-muted border border-border rounded-lg font-mono">
            <div className="font-semibold text-muted-foreground mb-1">Verify Params</div>
            <div className="whitespace-pre text-primary">{verifyParams ? JSON.stringify(verifyParams, null, 2) : 'No data'}</div>
          </div>
        </div>
      )}
      {verifyResponse !== undefined && !signingIn && (
        <div className="my-2">

          <div className="p-3 text-xs overflow-x-scroll bg-muted border border-border rounded-lg font-mono">
            <div className="font-semibold text-muted-foreground mb-1">Verify Response</div>
            <div className="whitespace-pre text-primary">{verifyResponse ? JSON.stringify(verifyResponse, null, 2) : 'No data'}</div>
          </div>
        </div>
      )}
      {signInResult && !signingIn && (
        <div className="my-2">

          <div className="p-3 text-xs overflow-x-scroll bg-muted border border-border rounded-lg font-mono">
            <div className="font-semibold text-muted-foreground mb-1">SIWF Result</div>
            <div className="whitespace-pre text-primary">{JSON.stringify(signInResult, null, 2)}</div>
          </div>
        </div>
      )}
    </div>
  );
} 