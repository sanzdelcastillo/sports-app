# Adds the walk-through to a copy of the Xcode project on the cloud Mac. The project we ship stays as it is.
require 'xcodeproj'

project = Xcodeproj::Project.open('ios/App/App.xcodeproj')
app = project.targets.find { |t| t.name == 'App' }
walk = project.new_target(:ui_test_bundle, 'Walk', :ios, '15.0')
walk.add_dependency(app)
file = project.main_group.new_group('Walk').new_file(File.expand_path('.github/iphone/Walk.swift'))
walk.add_file_references([file])
walk.build_configurations.each do |c|
  c.build_settings.merge!(
    'TEST_TARGET_NAME' => 'App',
    'PRODUCT_NAME' => 'Walk',
    'PRODUCT_BUNDLE_IDENTIFIER' => 'com.pitchside.app.walk',
    'GENERATE_INFOPLIST_FILE' => 'YES',
    'SWIFT_VERSION' => '5.0',
    'TARGETED_DEVICE_FAMILY' => '1,2'
  )
end
project.save
scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(app)
scheme.add_test_target(walk)
scheme.set_launch_target(app)
scheme.save_as(project.path, 'Walk')
