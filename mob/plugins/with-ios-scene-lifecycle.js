const fs = require("node:fs");
const path = require("node:path");
const {
  CodeGenerator,
  withAppDelegate,
  withInfoPlist,
  withPodfile,
} = require("expo/config-plugins");

const launchMethod = `  public override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {`;

const sceneStartup = `  private var processLaunchOptions: [UIApplication.LaunchOptionsKey: Any]?

${launchMethod}
    processLaunchOptions = launchOptions
    return true
  }

  fileprivate func connectSceneWindow(
    to windowScene: UIWindowScene,
    urlContext: UIOpenURLContext?,
    userActivity: NSUserActivity?
  ) -> UIWindow {
    if let window {
      window.windowScene = windowScene
      window.makeKeyAndVisible()
      return window
    }

    let window = UIWindow(windowScene: windowScene)
    self.window = window
    var launchOptions = processLaunchOptions ?? [:]
    processLaunchOptions = nil
    if let urlContext {
      launchOptions[.url] = urlContext.url
      launchOptions[.sourceApplication] = urlContext.options.sourceApplication
      launchOptions[.annotation] = urlContext.options.annotation
    }
    if let userActivity, userActivity.activityType == NSUserActivityTypeBrowsingWeb {
      launchOptions[.userActivityDictionary] = [
        UIApplication.LaunchOptionsKey.userActivityType.rawValue: userActivity.activityType,
        "UIApplicationLaunchOptionsUserActivityKey": userActivity,
      ] as [String: Any]
    }`;

const legacyFactoryLaunch = `#if os(iOS) || os(tvOS)
    window = UIWindow(frame: UIScreen.main.bounds)
    factory.startReactNative(
      withModuleName: "main",
      in: window,
      launchOptions: launchOptions)
#endif

    return super.application(application, didFinishLaunchingWithOptions: launchOptions)`;

const sceneFactoryLaunch = `    factory.startReactNative(
      withModuleName: "main",
      in: window,
      launchOptions: launchOptions)

    // Expo Dev Launcher needs the prepared React factory and window before its launch hook.
    _ = super.application(UIApplication.shared, didFinishLaunchingWithOptions: launchOptions)
    return window`;

const resourceBundleFloor = String.raw`
    # React Native adjusts native pod targets. CocoaPods creates resource bundles separately.
    minimum_ios = Gem::Version.new(podfile_properties['ios.deploymentTarget'] || min_ios_version_supported)
    installer.target_installation_results.pod_target_installation_results.each_value do |result|
      result.resource_bundle_targets.each do |target|
        target.build_configurations.each do |configuration|
          settings = configuration.build_settings
          version = settings['IPHONEOS_DEPLOYMENT_TARGET'].to_s
          next unless version.match?(/\A\d+(?:\.\d+)*\z/) && Gem::Version.new(version) < minimum_ios

          settings['IPHONEOS_DEPLOYMENT_TARGET'] = minimum_ios.to_s
        end
      end
    end`;

function withSceneAppDelegate(config) {
  return withAppDelegate(config, (modConfig) => {
    const { language, contents } = modConfig.modResults;
    if (language === "swift" && contents.includes("fileprivate func connectSceneWindow(")) {
      return modConfig;
    }
    if (language !== "swift" || !contents.includes(launchMethod) || !contents.includes(legacyFactoryLaunch)) {
      throw new Error("Alla Vostra's Expo iOS AppDelegate template changed. Review the scene startup config plugin.");
    }

    const sceneDelegate = fs.readFileSync(path.join(__dirname, "ios-scene-delegate.swift"), "utf8");
    const appDelegate = contents
      .replace("import ReactAppDependencyProvider", "import ReactAppDependencyProvider\nimport UIKit")
      .replace(launchMethod, sceneStartup)
      .replace(legacyFactoryLaunch, sceneFactoryLaunch);
    modConfig.modResults.contents = `${appDelegate.trimEnd()}\n\n${sceneDelegate}`;
    return modConfig;
  });
}

function withSceneManifest(config) {
  return withInfoPlist(config, (modConfig) => {
    modConfig.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [{
          UISceneConfigurationName: "Default Configuration",
          UISceneDelegateClassName: "$(PRODUCT_MODULE_NAME).SceneDelegate",
        }],
      },
    };
    return modConfig;
  });
}

function withPodResourceBundleFloor(config) {
  return withPodfile(config, (modConfig) => {
    modConfig.modResults.contents = CodeGenerator.mergeContents({
      src: modConfig.modResults.contents,
      newSrc: resourceBundleFloor,
      tag: "alla-vostra-ios-resource-bundle-deployment-target",
      anchor: /^\s*post_install do \|installer\|\s*$/,
      offset: 1,
      comment: "#",
    }).contents;
    return modConfig;
  });
}

module.exports = function withIosSceneLifecycle(config) {
  config = withSceneAppDelegate(config);
  config = withSceneManifest(config);
  return withPodResourceBundleFloor(config);
};
